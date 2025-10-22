import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';

@Entity('expenses')
export class Expense {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column()
  type: 'income' | 'expense'; // 'income' or 'expense'

  @Column()
  category: string;

  @Column({ type: 'date' })
  date: Date;

  @Column({ nullable: true })
  description?: string;

  @Column()
  userId: number;

  @ManyToOne(() => User, user => user.expenses)
  @JoinColumn({ name: 'userId' })
  user: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}