import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common'
import { NoteService } from './note.service'
import { Authorization } from '../auth/decorators/authorization.decorator'
import { CreateNoteDto } from './dto/create-note.dto'
import { User } from '@prisma/client'
import { UpdateNoteDto } from './dto/update-note.dto'
import { AuthorizedUser } from '../auth/decorators/authorized-user.decorator'

@Controller('notes')
@Authorization()
export class NoteController {
  constructor(private readonly noteService: NoteService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@AuthorizedUser() user: User, @Body() createNoteDto: CreateNoteDto) {
    return this.noteService.create(user.id, createNoteDto)
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(@AuthorizedUser() user: User) {
    return this.noteService.findAll(user.id)
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@AuthorizedUser() user: User, @Param('id') id: string) {
    return this.noteService.findOne(id, user.id)
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @AuthorizedUser() user: User,
    @Param('id') id: string,
    @Body() updateNoteDto: UpdateNoteDto,
  ) {
    return this.noteService.update(id, user.id, updateNoteDto)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@AuthorizedUser() user: User, @Param('id') id: string) {
    return this.noteService.remove(id, user.id)
  }
}
