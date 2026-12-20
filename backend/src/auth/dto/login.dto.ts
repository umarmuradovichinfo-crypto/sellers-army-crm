import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: "Email noto'g'ri" })
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Parol kamida 6 ta belgi' })
  password!: string;

  /** Ikki bosqichli kirish yoqilgan bo'lsa — autentifikator ilovasidagi 6 xonali kod */
  @IsOptional()
  @IsString()
  code?: string;
}
