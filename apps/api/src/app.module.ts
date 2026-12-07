import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { ContentController } from './content/content.controller';
import { ContentService } from './content/content.service';
import { SyllabusController } from './content/syllabus.controller';
import { SyllabusService } from './content/syllabus.service';
import { HealthController } from './health.controller';
import { InsightsController } from './insights/insights.controller';
import { InsightsService } from './insights/insights.service';
import { MilestoneService } from './insights/milestone.service';
import { LearningController } from './learning/learning.controller';
import { LearningService } from './learning/learning.service';
import { PlannerController } from './planner/planner.controller';
import { PlannerService } from './planner/planner.service';
import { PrismaService } from './prisma/prisma.service';
import { RevisionController } from './revision/revision.controller';
import { RevisionService } from './revision/revision.service';
import { TutorController } from './tutor/tutor.controller';
import { TutorService } from './tutor/tutor.service';
import { AssistantModule } from './modules/assistant/assistant.module';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 20 }]), AssistantModule],
  controllers: [
    HealthController,
    AuthController,
    SyllabusController,
    ContentController,
    TutorController,
    LearningController,
    RevisionController,
    PlannerController,
    InsightsController,
    AdminController,
  ],
  providers: [
    PrismaService,
    AuthService,
    JwtAuthGuard,
    RolesGuard,
    SyllabusService,
    ContentService,
    TutorService,
    LearningService,
    RevisionService,
    PlannerService,
    InsightsService,
    MilestoneService,
    AdminService,
  ],
})
export class AppModule {}
