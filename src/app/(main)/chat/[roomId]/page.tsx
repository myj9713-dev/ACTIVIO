'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchChatMessages, markMessagesAsRead } from '@/services/chatService';
import type { ChatMessage } from '@/types/chat';

export default function ChatRoomPage() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = params?.roomId;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;

    let active = true;
    setIsLoading(true);
    setErrorMessage(null);

    Promise.all([fetchChatMessages(roomId), markMessagesAsRead(roomId)])
      .then(([loadedMessages]) => {
        if (!active) return;
        setMessages(loadedMessages);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : '채팅방을 불러오지 못했습니다.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [roomId]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col px-4 py-6">
      <header className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          ← 뒤로가기
        </button>
        <h1 className="text-base font-semibold">1:1 채팅</h1>
        <span className="w-12" />
      </header>

      {isLoading && (
        <p className="py-10 text-center text-sm text-zinc-500">
          대화 내역을 불러오는 중...
        </p>
      )}

      {errorMessage && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {errorMessage}
        </div>
      )}

      {!isLoading && !errorMessage && (
        <div className="flex-1 space-y-2 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          {messages.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-400">
              아직 나눈 메시지가 없어요. 첫 메시지를 보내보세요!
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800"
              >
                {msg.content}
              </div>
            ))
          )}
        </div>
      )}
    </main>
  );
}
