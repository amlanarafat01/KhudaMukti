import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  ParseIntPipe,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';

import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { QueryReviewDto } from './dto/query-review.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@Controller('reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('reviews')
@ApiBearerAuth()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiOperation({ summary: 'Create a review for a delivered claim' })
  @Post()
  @Roles('RECEIVER')
  create(@Body() createReviewDto: CreateReviewDto, @CurrentUser() user: any) {
    return this.reviewsService.create(createReviewDto, String(user.id));
  }

  @ApiOperation({ summary: 'Get aggregated review count, average rating and star distribution' })
  @ApiQuery({ name: 'donorId', required: false, type: String })
  @Get('summary')
  getSummary(@Query('donorId') donorId?: string) {
    return this.reviewsService.getSummary(donorId);
  }

  @ApiOperation({ summary: 'List reviews with optional rating, donor and search filters' })
  @Get()
  findAll(@Query() query: QueryReviewDto) {
    return this.reviewsService.findAll(query);
  }

  @ApiOperation({ summary: 'Get a single review by ID' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reviewsService.findOne(id);
  }

  @ApiOperation({ summary: 'Update own review' })
  @Patch(':id')
  @Roles('RECEIVER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateReviewDto: UpdateReviewDto,
    @CurrentUser() user: any,
  ) {
    return this.reviewsService.update(id, updateReviewDto, String(user.id));
  }

  @ApiOperation({ summary: 'Delete own review (or any review as admin)' })
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    return this.reviewsService.remove(id, String(user.id), user.role);
  }
}
