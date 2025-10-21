import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { hash, verify } from 'argon2'
import { Request, Response } from 'express'
import { LoginDto } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { ResetPasswordDto } from './dto/reset-password.dto'
import { VerifyUserDto } from './dto/verify-user.dto'
import { IS_DEV } from '@/common/utils/is-dev.util'
import { MailService } from '../mail/mail.service'
import { VerificationService } from '../verification/verification.service'
import { JwtPayload } from './types/auth.types'
import { UserService } from '../user/user.service'
import { NoteService } from '../note/note.service'
import { toMs } from '@/common/utils/to-ms.util'

@Injectable()
export class AuthService {
  private readonly JWT_ACCESS_TOKEN_TTL: string
  private readonly JWT_REFRESH_TOKEN_TTL: string

  private readonly COOKIE_DOMAIN: string

  constructor(
    private readonly userService: UserService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly verificationService: VerificationService,
    private readonly noteService: NoteService,
  ) {
    this.JWT_ACCESS_TOKEN_TTL = configService.getOrThrow<string>('JWT_ACCESS_TOKEN_TTL')
    this.JWT_REFRESH_TOKEN_TTL = configService.getOrThrow<string>('JWT_REFRESH_TOKEN_TTL')

    this.COOKIE_DOMAIN = configService.getOrThrow<string>('COOKIE_DOMAIN')
  }

  async register(dto: RegisterDto) {
    const { name, email, password } = dto

    const existingUser = await this.userService.findByEmail(email)

    if (existingUser) {
      throw new ConflictException('User with this email already exists')
    }

    const user = await this.userService.create({
      name,
      email,
      password: await hash(password),
    })

    const code = await this.verificationService.create({ userId: user.id })
    try {
      await this.mailService.sendEmailVerification(user.email, code.code)
    } catch {
      await this.verificationService.remove(code.id)
      await this.userService.remove(user.id)

      throw new BadRequestException('Failed to send verification code')
    }

    await this.noteService.create(user.id, {
      title: 'Dreamnote 101',
      content: 'This is your first note',
    })

    return {
      message: 'Check your email to continue registration process',
    }
  }

  async login(res: Response, dto: LoginDto) {
    const { email, password } = dto

    const user = await this.userService.findByEmail(email)

    if (!user) {
      throw new UnauthorizedException('Invalid credentials')
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('User is not verified')
    }

    const isPasswordValid = await verify(user.password, password)

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials')
    }

    return this.auth(res, user.id)
  }

  async verifyEmail(dto: VerifyUserDto) {
    const code = await this.verificationService.findByCode(dto.code)

    if (!code) {
      throw new BadRequestException('Invalid verification code')
    }

    const user = await this.userService.findOne(code.userId)

    if (!user) {
      throw new BadRequestException('Could not verify email')
    }

    if (user.isVerified) {
      throw new ConflictException('User already verified')
    }

    await this.userService.update(user.id, { isVerified: true })
    await this.verificationService.remove(code.id)

    return true
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.userService.findByEmail(dto.email)

    if (!user) {
      throw new BadRequestException('User not found')
    }

    await this.userService.update(user.id, { password: await hash(dto.password) })

    return true
  }

  async refresh(req: Request, res: Response) {
    const refreshToken = req.cookies.refreshToken

    if (!refreshToken) {
      throw new UnauthorizedException('Invalid refresh token')
    }

    const payload: JwtPayload = await this.jwtService.verifyAsync(refreshToken)

    if (payload.id) {
      const user = await this.userService.findOne(payload.id)

      if (!user) {
        throw new BadRequestException('Could not refresh token')
      }

      return this.auth(res, user.id)
    }
  }

  async logout(res: Response) {
    this.setCookie(res, 'refreshToken', new Date(0))

    return true
  }

  async validate(id: string) {
    const user = await this.userService.findOne(id)

    if (!user) {
      throw new BadRequestException('Could not validate')
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
    }
  }

  private auth(res: Response, id: string) {
    const { accessToken, refreshToken } = this.generateTokens(id)

    this.setCookie(res, refreshToken, new Date(Date.now() + toMs(this.JWT_REFRESH_TOKEN_TTL)))

    return { accessToken }
  }

  private generateTokens(id: string) {
    const payload: JwtPayload = { id }

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.JWT_ACCESS_TOKEN_TTL,
    })

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.JWT_REFRESH_TOKEN_TTL,
    })

    return { accessToken, refreshToken }
  }

  private setCookie(res: Response, value: string, expires: Date) {
    res.cookie('refreshToken', value, {
      httpOnly: true,
      domain: this.COOKIE_DOMAIN,
      expires,
      secure: !IS_DEV,
      sameSite: !IS_DEV ? 'lax' : 'none',
    })
  }
}
