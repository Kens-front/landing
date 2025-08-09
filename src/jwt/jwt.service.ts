import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { User } from "src/user/entities/user.entity";
import { ITokenData } from "src/user/types";



@Injectable()
export class JwtPort {
    constructor(private jwtService: JwtService) {}

    generateToken(data: ITokenData) {
        return this.jwtService.sign(data, {secret: 'secret-key'});
    }

    decodeToken(token: string) {
        try {
             return this.jwtService.decode(token)
        } catch(e) {
            console.warn('Проблема с токеном')
        }
    }

    verifayToken(token: string) {
        try {
             return this.jwtService.verify(token, {secret: 'scret-key'})
        } catch(e) {
            console.warn('Проблема с токеном')
        }
    }
}