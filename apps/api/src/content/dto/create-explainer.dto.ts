import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProcessPresetDto {
  @IsString()
  @IsNotEmpty()
  pid!: string;

  @IsInt()
  @Min(0)
  @Max(50)
  arrivalTime!: number;

  @IsInt()
  @Min(1)
  @Max(50)
  burstTime!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  priority?: number;
}

export class ExplainerConfigDto {
  @IsOptional()
  @IsString()
  defaultAlgorithm?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  defaultQuantum?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => ProcessPresetDto)
  processes!: ProcessPresetDto[];
}

export class CreateExplainerDto {
  @IsString()
  @IsNotEmpty()
  conceptId!: string;

  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  kind!: string;

  @ValidateNested()
  @Type(() => ExplainerConfigDto)
  config!: ExplainerConfigDto;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;
}
