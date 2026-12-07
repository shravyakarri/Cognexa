import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  AssistantCitation,
  AssistantHistoryItem,
  ConversationDetailRecord,
  ConversationStore,
  ConversationSummaryRecord,
} from '../interfaces/assistant.interfaces';

@Injectable()
export class PrismaConversationStore implements ConversationStore {
  constructor(private readonly prisma: PrismaService) {}

  async createConversation(userId: string, title: string): Promise<{ id: string }> {
    const conv = await this.prisma.conversation.create({
      data: { userId, title },
      select: { id: true },
    });
    return conv;
  }

  async verifyOwnership(conversationId: string, userId: string): Promise<void> {
    const existing = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { userId: true },
    });
    if (!existing) {
      throw new NotFoundException('Conversation not found');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }
  }

  async getRecentHistory(
    conversationId: string,
    limit: number,
  ): Promise<AssistantHistoryItem[]> {
    const recent = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return recent.reverse().map((m) => ({
      role: m.role === 'USER' ? 'user' : 'assistant',
      content: m.content,
    }));
  }

  async appendUserMessage(conversationId: string, content: string): Promise<void> {
    await this.prisma.message.create({
      data: { conversationId, role: 'USER', content },
    });
  }

  async appendAssistantMessage(
    conversationId: string,
    content: string,
    citations: AssistantCitation[],
    isUncertain: boolean,
    isPartial = false,
  ): Promise<void> {
    if (!content.trim()) return;
    await this.prisma.message.create({
      data: {
        conversationId,
        role: 'ASSISTANT',
        content,
        citations: citations as unknown as Prisma.InputJsonValue,
        isUncertain,
        isPartial: isPartial ? true : null,
      },
    });
  }

  async listConversations(userId: string): Promise<ConversationSummaryRecord[]> {
    return this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
  }

  async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<ConversationDetailRecord> {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }
    return conv;
  }
}
