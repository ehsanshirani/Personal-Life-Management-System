import { Controller, Get, Query } from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import { searchSchema, type Search } from './search.schemas.js';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searches: SearchService) {}

  @Get()
  search(
    @OwnerId() ownerId: string,
    @Query({ schema: searchSchema }) query: Search,
  ) {
    return this.searches.search(ownerId, query);
  }
}
