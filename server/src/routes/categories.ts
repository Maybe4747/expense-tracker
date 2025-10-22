import { Router, Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Category } from '../entity/Category';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const categoryRepository = AppDataSource.getRepository(Category);

// Get all categories for the authenticated user
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    
    // Get all user's categories
    const categories = await categoryRepository.find({
      where: { userId },
      order: { createdAt: 'ASC' }
    });
    
    // Predefined categories
    const predefinedCategories = [
      // Expense categories
      { name: '餐饮', type: 'expense' },
      { name: '交通', type: 'expense' },
      { name: '购物', type: 'expense' },
      { name: '娱乐', type: 'expense' },
      { name: '住房', type: 'expense' },
      { name: '医疗', type: 'expense' },
      { name: '教育', type: 'expense' },
      { name: '其他', type: 'expense' },
      
      // Income categories
      { name: '工资', type: 'income' },
      { name: '兼职', type: 'income' },
      { name: '理财', type: 'income' },
      { name: '红包', type: 'income' },
      { name: '其他', type: 'income' }
    ];
    
    res.json({ 
      customCategories: categories,
      predefinedCategories 
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new category
router.post('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { name, type } = req.body;
    const userId = (req as any).user.id;

    // Validate required fields
    if (!name || !type) {
      return res.status(400).json({ error: 'Name and type are required' });
    }

    // Validate type
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: 'Type must be either "income" or "expense"' });
    }

    // Check if user has reached the limit of custom categories (max 20)
    const userCategoryCount = await categoryRepository.count({
      where: { userId }
    });

    if (userCategoryCount >= 20) {
      return res.status(400).json({ error: 'Maximum number of custom categories (20) reached' });
    }

    // Check if category already exists for this user
    const existingCategory = await categoryRepository.findOne({
      where: { name, userId }
    });

    if (existingCategory) {
      return res.status(409).json({ error: 'Category with this name already exists' });
    }

    // Create new category
    const category = new Category();
    category.name = name;
    category.type = type;
    category.userId = userId;

    const savedCategory = await categoryRepository.save(category);

    res.status(201).json({ 
      message: 'Category created successfully', 
      category: savedCategory 
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a category
router.put('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, type } = req.body;
    const userId = (req as any).user.id;

    // Find the category
    const category = await categoryRepository.findOne({
      where: { id: parseInt(id, 10), userId }
    });

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Update fields if provided
    if (name !== undefined) {
      // Check if new name already exists for this user
      const existingCategory = await categoryRepository.findOne({
        where: { name, userId }
      });

      if (existingCategory && existingCategory.id !== parseInt(id, 10)) {
        return res.status(409).json({ error: 'Category with this name already exists' });
      }
      
      category.name = name;
    }

    if (type !== undefined) {
      // Note: We don't allow changing the type after creation as per requirements
      return res.status(400).json({ error: 'Category type cannot be changed after creation' });
    }

    const updatedCategory = await categoryRepository.save(category);

    res.json({ 
      message: 'Category updated successfully', 
      category: updatedCategory 
    });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a category
router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    const category = await categoryRepository.findOne({
      where: { id: parseInt(id, 10), userId }
    });

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await categoryRepository.remove(category);

    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;