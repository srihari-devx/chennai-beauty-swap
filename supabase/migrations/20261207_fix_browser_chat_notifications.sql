-- ==============================================================
-- IMPROVE CHAT BROWSER NOTIFICATIONS
-- Ensures consistent Swaptics message notification copy and realtime
-- Run this in Supabase Dashboard -> SQL Editor
-- ==============================================================

-- 1. Update automatic chat message trigger text
CREATE OR REPLACE FUNCTION public.handle_new_chat_message()
RETURNS TRIGGER AS $$
DECLARE
  v_chat RECORD;
  v_recipient_id UUID;
  v_sender_name TEXT;
  v_recent_notif UUID;
BEGIN
  SELECT id, buyer_id, seller_id INTO v_chat
  FROM public.chats
  WHERE id = NEW.chat_id;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF v_chat.buyer_id = NEW.sender_id THEN
    v_recipient_id := v_chat.seller_id;
  ELSIF v_chat.seller_id = NEW.sender_id THEN
    v_recipient_id := v_chat.buyer_id;
  ELSE
    RETURN NEW;
  END IF;

  -- Avoid duplicate notifications within 2 seconds for the same chat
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

  SELECT COALESCE(NULLIF(TRIM(full_name), ''), 'Someone') INTO v_sender_name
  FROM public.profiles
  WHERE user_id = NEW.sender_id;

  IF v_sender_name IS NULL THEN
    v_sender_name := 'Someone';
  END IF;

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
    'You have a message in Swaptics',
    v_sender_name || ' sent you a message. Click to open the message directly.',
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

-- 2. Update send_chat_notification RPC with matching copy
CREATE OR REPLACE FUNCTION public.send_chat_notification(
  p_chat_id UUID,
  p_preview_text TEXT DEFAULT 'Click to open the message directly.'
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

  SELECT id, buyer_id, seller_id INTO v_chat
  FROM public.chats
  WHERE id = p_chat_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Chat not found';
  END IF;

  IF v_chat.buyer_id != v_caller_id AND v_chat.seller_id != v_caller_id THEN
    RAISE EXCEPTION 'Forbidden: You are not a participant in this chat';
  END IF;

  IF v_chat.buyer_id = v_caller_id THEN
    v_recipient_id := v_chat.seller_id;
  ELSE
    v_recipient_id := v_chat.buyer_id;
  END IF;

  SELECT COALESCE(NULLIF(TRIM(full_name), ''), 'Someone') INTO v_sender_name
  FROM public.profiles
  WHERE user_id = v_caller_id;

  IF v_sender_name IS NULL THEN
    v_sender_name := 'Someone';
  END IF;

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
    'You have a message in Swaptics',
    v_sender_name || ' sent you a message. Click to open the message directly.',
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

-- 3. Ensure both notifications and messages broadcast via Realtime
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;
