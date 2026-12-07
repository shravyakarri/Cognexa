import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CheckPyqDto {
  @IsOptional()
  @IsString()
  selectedOption?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedOptions?: string[];

  @IsOptional()
  @IsNumber()
  numericAnswer?: number;
}

export class SaveAttemptAnswerDto {
  @IsOptional()
  @IsString()
  selectedOption?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedOptions?: string[];

  @IsOptional()
  @IsNumber()
  numericAnswer?: number | null;

  @IsOptional()
  @IsBoolean()
  markedForReview?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  timeSpentSeconds?: number;
}
