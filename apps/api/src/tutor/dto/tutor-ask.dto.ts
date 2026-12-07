import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class QuestionContextDto {
  @IsOptional()
  @IsString()
  stem?: string;

  @IsOptional()
  @IsString()
  studentAnswer?: string;

  @IsOptional()
  @IsString()
  questionId?: string;
}

export class TutorStreamDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(2000)
  query!: string;

  @IsOptional()
  @IsIn(['explain', 'hint', 'solution', 'check', 'simpler'])
  mode?: 'explain' | 'hint' | 'solution' | 'check' | 'simpler' = 'explain';

  @ValidateIf((o) => o.mode === 'hint')
  @IsInt()
  @Min(1)
  @Max(3)
  hintLevel?: number;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => QuestionContextDto)
  questionContext?: QuestionContextDto;
}
