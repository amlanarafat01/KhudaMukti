import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { DeliveryStatus } from '../entities/delivery-status.enum.js';

export class QueryDeliveryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: DeliveryStatus, description: 'Filter deliveries by status' })
  @IsOptional()
  @IsEnum(DeliveryStatus)
  status?: DeliveryStatus;
}
