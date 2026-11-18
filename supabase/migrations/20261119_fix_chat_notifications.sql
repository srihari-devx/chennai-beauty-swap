-- ==============================================================
-- FIX CHAT NOTIFICATIONS (Automatic Trigger + RPC + Realtime)
-- Run this in Supabase Dashboard → SQL Editor
-- ==============================================================

-- 1. Ensure notifications table has correct columns and types
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  related_id uuid DEFAULT null,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Ensure RLS is enabled
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 2. Ensure RLS policies on notifications allow user access
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow chat participants to insert notifications for the other participant
DROP POLICY IF EXISTS "Participants can insert chat notifications" ON public.notifications;
CREATE POLICY "Participants can insert chat notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id != auth.uid()
  );

-- 3. Fix the send_chat_notification RPC function
-- Fixes type error: related_id is UUID, so p_chat_id must not be cast to TEXT
CREATE OR REPLACE FUNCTION public.send_chat_notification(
  p_chat_id UUID,
  p_preview_text TEXT DEFAULT 'You have a new message. Open the chat to read it.'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_chat RECORD;
  v_caller_id UUID;
  v_recipient_id UUID;
  v_sender_name TEXT;
  v_notification_id UUID;
BEGIN
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Must be logged in';
  END IF;

  -- 1. Validate chat exists and caller is a participant
  SELECT id, buyer_id, seller_id INTO v_chat
  FROM public.chats
  WHERE id = p_chat_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Chat not found';
  END IF;

  IF v_chat.buyer_id != v_caller_id AND v_chat.seller_id != v_caller_id THEN
    RAISE EXCEPTION 'Forbidden: You are not a participant in this chat';
  END IF;

  -- 2. Determine recipient (the other participant)
  IF v_chat.buyer_id = v_caller_id THEN
    v_recipient_id := v_chat.seller_id;
  ELSE
    v_recipient_id := v_chat.buyer_id;
  END IF;

  -- 3. Fetch sender display name
  SELECT COALESCE(NULLIF(TRIM(full_name), ''), 'Someone') INTO v_sender_name
  FROM public.profiles
  WHERE user_id = v_caller_id;

  IF v_sender_name IS NULL THEN
    v_sender_name := 'Someone';
  END IF;

  -- 4. Avoid duplicate notifications within 2 seconds for the same chat
  SELECT id INTO v_notification_id
  FROM public.notifications
  WHERE user_id = v_recipient_id
    AND type = 'message'
    AND related_id = p_chat_id
    AND created_at > (NOW() - INTERVAL '2 seconds')
  LIMIT 1;

  IF v_notification_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'notification_id', v_notification_id,
      'deduplicated', true
    );
  END IF;

  -- 5. Insert notification for recipient (related_id as UUID)
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_id,
    is_read,
    created_at
  ) VALUES (
    v_recipient_id,
    'message',
    'New message from ' || v_sender_name,
    COALESCE(p_preview_text, 'You have a new message. Open the chat to read it.'),
    p_chat_id,
    FALSE,
    NOW()
  )
  RETURNING id INTO v_notification_id;

  RETURN jsonb_build_object(
    'success', true,
    'notification_id', v_notification_id,
    'recipient_id', v_recipient_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.send_chat_notification(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_chat_notification(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_chat_notification(UUID, TEXT) TO service_role;

-- 4. AUTOMATIC DATABASE TRIGGER: Create notification on every message insert
-- This ensures notifications are ALWAYS sent even if client-side RPC is skipped or fails!
CREATE OR REPLACE FUNCTION public.handle_new_chat_message()
RETURNS TRIGGER AS $$
DECLARE
  v_chat RECORD;
  v_recipient_id UUID;
  v_sender_name TEXT;
  v_recent_notif UUID;
BEGIN
  -- 1. Get chat participants
  SELECT id, buyer_id, seller_id INTO v_chat
  FROM public.chats
  WHERE id = NEW.chat_id;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  -- 2. Identify the other participant (recipient)
  IF v_chat.buyer_id = NEW.sender_id THEN
    v_recipient_id := v_chat.seller_id;
  ELSIF v_chat.seller_id = NEW.sender_id THEN
    v_recipient_id := v_chat.buyer_id;
  ELSE
    -- Sender is neither buyer nor seller
    RETURN NEW;
  END IF;

  -- 3. Avoid spamming notifications if multiple messages sent in under 2 seconds
  SELECT id INTO v_recent_notif
  FROM public.notifications
  WHERE user_id = v_recipient_id
    AND type = 'message'
    AND related_id = NEW.chat_id
    AND created_at > (NOW() - INTERVAL '2 seconds')
  LIMIT 1;

  IF v_recent_notif IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- 4. Fetch sender's name
  SELECT COALESCE(NULLIF(TRIM(full_name), ''), 'Someone') INTO v_sender_name
  FROM public.profiles
  WHERE user_id = NEW.sender_id;

  IF v_sender_name IS NULL THEN
    v_sender_name := 'Someone';
  END IF;

  -- 5. Insert notification
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_id,
    is_read,
    created_at
  ) VALUES (
    v_recipient_id,
    'message',
    'New message from ' || v_sender_name,
    'You have a new message. Open the chat to read it.',
    NEW.chat_id,
    FALSE,
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_new_chat_message ON public.messages;
CREATE TRIGGER trigger_new_chat_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_chat_message();

-- 5. Ensure notifications table is broadcast in Supabase Realtime
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
