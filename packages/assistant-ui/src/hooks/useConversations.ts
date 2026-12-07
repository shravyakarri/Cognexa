import { useCallback, useEffect, useState } from 'react';
import { ChatMessage, ConversationSummary } from '@cognexa/assistant-contracts';
import { AssistantClient } from '../client/assistantClient';

export function useConversations(client: AssistantClient, autoLoad = true) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const list = await client.listConversations();
    setConversations(list);
  }, [client]);

  useEffect(() => {
    if (autoLoad) {
      void refresh();
    }
  }, [autoLoad, refresh]);

  const selectConversation = useCallback(
    async (id: string) => {
      setLoading(true);
      try {
        const conv = await client.getConversation(id);
        if (conv) {
          setActiveConversationId(conv.id);
          setMessages(conv.messages);
        }
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  const startNewConversation = useCallback(() => {
    setActiveConversationId(undefined);
    setMessages([]);
  }, []);

  return {
    conversations,
    activeConversationId,
    setActiveConversationId,
    messages,
    setMessages,
    loading,
    refresh,
    selectConversation,
    startNewConversation,
  };
}
