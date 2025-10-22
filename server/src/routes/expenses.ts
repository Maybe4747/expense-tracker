import { Router, Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Expense } from '../entity/Expense';
import { authenticateToken } from '../middleware/auth';
import { User } from '../entity/User';

const router = Router();
const expenseRepository = AppDataSource.getRepository(Expense);
const userRepository = AppDataSource.getRepository(User);

// Get all expenses for the authenticated user
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    
    // Get query parameters for filtering
    const { type, category, startDate, endDate } = req.query;
    
    // Build query
    let query = expenseRepository.createQueryBuilder('expense')
      .where('expense.userId = :userId', { userId })
      .orderBy('expense.date', 'DESC') // Order by date descending
      .addOrderBy('expense.createdAt', 'DESC'); // Then by creation time descending
    
    // Apply filters if provided
    if (type) {
      query = query.andWhere('expense.type = :type', { type });
    }
    
    if (category) {
      query = query.andWhere('expense.category = :category', { category });
    }
    
    if (startDate) {
      query = query.andWhere('expense.date >= :startDate', { startDate });
    }
    
    if (endDate) {
      query = query.andWhere('expense.date <= :endDate', { endDate });
    }
    
    const expenses = await query.getMany();
    
    res.json({ expenses });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new expense
router.post('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { amount, type, category, date, description } = req.body;
    const userId = (req as any).user.id;

    // Validate required fields
    if (!amount || !type || !category || !date) {
      return res.status(400).json({ error: 'Amount, type, category, and date are required' });
    }

    // Validate type
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: 'Type must be either "income" or "expense"' });
    }

    // Validate amount
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }

    // Create new expense
    const expense = new Expense();
    expense.amount = amountNum;
    expense.type = type;
    expense.category = category;
    expense.date = new Date(date);
    expense.description = description || null;
    expense.userId = userId;

    const savedExpense = await expenseRepository.save(expense);

    res.status(201).json({ 
      message: 'Expense created successfully', 
      expense: savedExpense 
    });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a specific expense
router.get('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    const expense = await expenseRepository.findOne({
      where: { id: parseInt(id, 10), userId }
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ expense });
  } catch (error) {
    console.error('Get expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update an expense
router.put('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { amount, type, category, date, description } = req.body;
    const userId = (req as any).user.id;

    // Find the expense
    const expense = await expenseRepository.findOne({
      where: { id: parseInt(id, 10), userId }
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    // Update fields if provided
    if (amount !== undefined) {
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ error: 'Amount must be a positive number' });
      }
      expense.amount = amountNum;
    }

    if (type !== undefined) {
      if (!['income', 'expense'].includes(type)) {
        return res.status(400).json({ error: 'Type must be either "income" or "expense"' });
      }
      expense.type = type;
    }

    if (category !== undefined) {
      expense.category = category;
    }

    if (date !== undefined) {
      expense.date = new Date(date);
    }

    if (description !== undefined) {
      expense.description = description;
    }

    const updatedExpense = await expenseRepository.save(expense);

    res.json({ 
      message: 'Expense updated successfully', 
      expense: updatedExpense 
    });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete an expense
router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    const expense = await expenseRepository.findOne({
      where: { id: parseInt(id, 10), userId }
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    await expenseRepository.remove(expense);

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;