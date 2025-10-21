import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator'

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 32)
  name: string

  @IsEmail()
  email: string

  @IsString()
  @IsNotEmpty()
  @Length(6, 128)
  password: string

  @IsBoolean()
  @IsOptional()
  isVerified?: boolean
}
