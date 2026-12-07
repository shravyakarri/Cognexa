import { Body, Controller, Get, Param, Patch, Post, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { Prisma, ReviewStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ContentService } from './content.service';
import { CreateExplainerDto } from './dto/create-explainer.dto';

@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('sources')
  createSource(@Body() body: { title: string; author?: string; license?: string; url?: string }) {
    return this.contentService.createSource(body);
  }

  @Get('sources')
  listSources() {
    return this.contentService.listSources();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('resources')
  createResource(@Body() body: { conceptId: string; sourceId?: string; title: string; content: string }) {
    return this.contentService.createResource(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Patch('resources/:id/status')
  updateResourceStatus(@Param('id') id: string, @Body() body: { status: ReviewStatus }) {
    return this.contentService.updateResourceStatus(id, body.status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Post('questions')
  createQuestion(
    @Body()
    body: {
      topicId: string;
      sourceId?: string;
      stem: string;
      year?: number;
      isAiGenerated?: boolean;
      options: Array<{ label: string; text: string; isCorrect: boolean }>;
      explanation?: string;
    },
  ) {
    return this.contentService.createQuestion(body);
  }

  @Get('topics/:topicId/questions')
  listPublishedQuestions(@Param('topicId') topicId: string) {
    return this.contentService.listPublishedQuestionsByTopic(topicId);
  }

  @Get('topics/:topicId/lesson')
  getTopicLesson(@Param('topicId') topicId: string) {
    return this.contentService.getTopicLesson(topicId);
  }

  @Get('concepts/:conceptId/explainers')
  listExplainersByConcept(@Param('conceptId') conceptId: string) {
    return this.contentService.listPublishedExplainersByConcept(conceptId);
  }

  @Get('explainers/:slug')
  getExplainerBySlug(@Param('slug') slug: string) {
    return this.contentService.getPublishedExplainerBySlug(slug);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @Post('explainers')
  createExplainer(@Body() body: CreateExplainerDto) {
    return this.contentService.createExplainer({
      ...body,
      config: body.config as unknown as Prisma.InputJsonValue,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Patch('explainers/:id/status')
  updateExplainerStatus(@Param('id') id: string, @Body() body: { status: ReviewStatus }) {
    return this.contentService.updateExplainerStatus(id, body.status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CURATOR', 'ADMIN')
  @Patch('questions/:id/status')
  updateQuestionStatus(@Param('id') id: string, @Body() body: { status: ReviewStatus }) {
    return this.contentService.updateQuestionStatus(id, body.status);
  }
}
