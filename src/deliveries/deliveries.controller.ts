import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  ParseIntPipe,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';

import { DeliveriesService } from './deliveries.service.js';
import { CreateDeliveryDto } from './dto/create-delivery.dto.js';
import { QueryDeliveryDto } from './dto/query-delivery.dto.js';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto.js';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';

@Controller('deliveries')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('deliveries')
@ApiBearerAuth()
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @ApiOperation({ summary: 'List open delivery tasks available for volunteers' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @Get('open')
  @Roles('VOLUNTEER')
  findOpenDeliveries(@Query() query: PaginationQueryDto) {
    return this.deliveriesService.findOpenDeliveries(query);
  }

  @ApiOperation({ summary: 'List deliveries assigned to the current volunteer' })
  @Get('my')
  @Roles('VOLUNTEER')
  findMyDeliveries(@Query() query: QueryDeliveryDto, @CurrentUser() user: any) {
    return this.deliveriesService.findMyDeliveries(String(user.id), query);
  }

  @ApiOperation({ summary: 'Admin: list all deliveries with optional status filter' })
  @Get()
  @Roles('ADMIN')
  findAll(@Query() query: QueryDeliveryDto) {
    return this.deliveriesService.findAll(query);
  }

  @ApiOperation({ summary: 'Get a single delivery by ID (admin or assigned/open volunteer)' })
  @Get(':id')
  @Roles('VOLUNTEER', 'ADMIN')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    return this.deliveriesService.findOne(id, String(user.id), user.role);
  }

  @ApiOperation({ summary: 'Accept an open delivery task atomically' })
  @Patch(':id/accept')
  @Roles('VOLUNTEER')
  acceptDelivery(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.deliveriesService.acceptDelivery(id, String(user.id));
  }

  @ApiOperation({ summary: 'Advance assigned delivery status (PICKED_UP or DELIVERED)' })
  @Patch(':id/status')
  @Roles('VOLUNTEER')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDeliveryStatusDto: UpdateDeliveryStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.deliveriesService.updateStatus(
      id,
      updateDeliveryStatusDto,
      String(user.id),
    );
  }

  @ApiOperation({ summary: 'Admin: manually create a delivery for a claim' })
  @Post()
  @Roles('ADMIN')
  create(@Body() createDeliveryDto: CreateDeliveryDto) {
    return this.deliveriesService.create(createDeliveryDto);
  }

  @ApiOperation({ summary: 'Admin: delete a delivery' })
  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.deliveriesService.remove(id);
  }
}
