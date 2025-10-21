import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateVerificationCodeDto {
  @IsString()
  @IsNotEmpty()
  userId: string
}
