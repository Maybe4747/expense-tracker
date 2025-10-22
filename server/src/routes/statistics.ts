import { Router, Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Expense } from '../entity/Expense';
import { authenticateToken } from '../middleware/auth';
import { getStartOfMonth, getEndOfMonth } from '../utils/date';

const router = Router();
const expenseRepository = AppDataSource.getRepository(Expense);

// Get monthly statistics for the authenticated user
router.get('/monthly', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { month, year } = req.query;

    // Use current month/year if not provided
    const targetMonth = month ? parseInt(month as string, 10) - 1 : new Date().getMonth(); // Month is 0-indexed
    const targetYear = year ? parseInt(year as string, 10) : new Date().getFullYear();

    // Create date range for the specified month
    const startDate = new Date(targetYear, targetMonth, 1);
    const endDate = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999); // Last day of month

    // Get all expenses for the user in the specified month using query builder
    const expenses = await expenseRepository.createQueryBuilder('expense')
      .where('expense.userId = :userId', { userId })
      .andWhere('expense.date BETWEEN :startDate AND :endDate', { 
        startDate, 
        endDate 
      })
      .getMany();

    // Calculate totals
    let totalIncome = 0;
    let totalExpense = 0;
    
    expenses.forEach(expense => {
      if (expense.type === 'income') {
        totalIncome += parseFloat(expense.amount.toString());
      } else {
        totalExpense += parseFloat(expense.amount.toString());
      }
    });

    const balance = totalIncome - totalExpense;

    // Get expenses by category
    const categoryTotals: { [key: string]: { income: number, expense: number } } = {};
    
    expenses.forEach(expense => {
      if (!categoryTotals[expense.category]) {
        categoryTotals[expense.category] = { income: 0, expense: 0 };
      }
      
      if (expense.type === 'income') {
        categoryTotals[expense.category].income += parseFloat(expense.amount.toString());
      } else {
        categoryTotals[expense.category].expense += parseFloat(expense.amount.toString());
      }
    });

    // Get daily expenses for the month (for trend analysis)
    const dailyExpenses: { [key: string]: { income: number, expense: number } } = {};
    
    expenses.forEach(expense => {
      const dateStr = expense.date.toISOString().split('T')[0];
      
      if (!dailyExpenses[dateStr]) {
        dailyExpenses[dateStr] = { income: 0, expense: 0 };
      }
      
      if (expense.type === 'income') {
        dailyExpenses[dateStr].income += parseFloat(expense.amount.toString());
      } else {
        dailyExpenses[dateStr].expense += parseFloat(expense.amount.toString());
      }
    });

    res.json({
      summary: {
        totalIncome,
        totalExpense,
        balance,
        month: targetMonth + 1, // Convert back to 1-indexed
        year: targetYear
      },
      byCategory: categoryTotals,
      byDay: dailyExpenses
    });
  } catch (error) {
    console.error('Get monthly statistics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;