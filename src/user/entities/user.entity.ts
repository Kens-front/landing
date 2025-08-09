import { Column, DeleteDateColumn, Entity, PrimaryGeneratedColumn, TableInheritance } from "typeorm";
import { Role } from "../types";


@Entity({ name: 'users' })
@TableInheritance({ column: { type: "varchar", name: "type" } })
export class User {
    @PrimaryGeneratedColumn()
    id: number

    @Column()
    first_name: string

    @Column()
    last_name: string

    @Column()
    email: string

    @Column()
    phone: string

    @Column()
    role: Role

    @Column({ nullable: true }) 
    login: string

    @Column()
    password: string

    @DeleteDateColumn()
    deletedAt?: Date;
}
