import Router from 'express';
import { userRouter } from './user';
import { spaceRouter } from './space';
import { adminRouter } from './admin';
import { CreateAvatarSchema, CreateElementSchema, CreateMapSchema, SignInSchema, SignUpSchema, UpdateElementSchema } from '../../types';
import bcrypt from 'bcrypt';
import client from '@repo/db/client';
import jwt from 'jsonwebtoken';
import { userMiddleware } from '../../middlewares/user';
import { adminMiddleware } from '../../middlewares/admin';

export const router = Router();

router.post('/auth/signup', async (req, res) => {
  const parsedData = SignUpSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Invalid data' });
    return;
  }

  const hashedPassword = await bcrypt.hash(parsedData.data.password, 10);

  try {
    const user = await client.user.create({
      data: {
        username: parsedData.data.username,
        password: hashedPassword,
        role: parsedData.data.type === 'admin' ? 'ADMIN' : 'USER',
      },
    });

    res.json({ message: 'User created', userId: user.id });
  } catch(e) {
    res.status(400).json({ message: 'User already exists.' });
  }

});

router.post('/auth/signin', async (req, res) => {
  const parsedData = SignInSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Invalid data' });
    return;
  }

  try {
    const user = await client.user.findUnique({
      where: {
        username: parsedData.data.username,
      },
    });
    if(!user) {
      res.status(403).json({ message: 'User not found' });
      return;
    }

    const isPasswordValid = await bcrypt.compare(parsedData.data.password, user.password);

    if(!isPasswordValid) {
      res.status(403).json({ message: 'Invalid password' });
      return;
    }

    const token = jwt.sign({ userId: user?.id, username: user?.username, role: user?.role === "ADMIN" ? "admin" : "user" }, process.env.JWT_SECRET || 'secret');

    res.json({ message: 'User logged in', token });
  } catch (e) {
    res.status(500).json({ message: 'Error logging in' });
  }
});

router.get('/elements', userMiddleware, async (req, res) => {
  try {
    const elements = await client.element.findMany();
    res.json({ elements });
  } catch (e) {
    res.status(500).json({ message: 'Error getting elements' });
  }
})

router.post('/element', adminMiddleware, async (req, res) => {
  const parsedData = CreateElementSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Invalid data' }); 
    return;
  }

  try {
    const element = await client.element.create({
      data: {
        name: parsedData.data.name,
        imageUrl: parsedData.data.image,
        height: `${parsedData.data.height}`,
        width: `${parsedData.data.width}`,
        static: parsedData.data.static,
      }
    });

    res.json({ message: 'Element created', elementId: element.id });
  } catch (e) {
    res.status(500).json({ message: 'Error creating element' });
  }

});

router.put('/element/:id', adminMiddleware, async (req, res) => {
  const parsedData = UpdateElementSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Invalid data' });
    return;
  }
  try {
    const element = await client.element.update({
      where: {
        id: req.params.id,
      },
      data: {
        imageUrl: parsedData.data.imageUrl,
      }
    });
    res.json({ message: 'Element updated', elementId: element.id });
  } catch (e) {
    res.status(500).json({ message: 'Error updating element' });
  }
});

router.post('/avatar', adminMiddleware, async (req, res) => {
  console.log('request here')
  const parsedData = CreateAvatarSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Invalid data' });
    return;
  }
  try {
    const avatar = await client.avatar.create({
      data: {
        name: parsedData.data.name,
        imageUrl: parsedData.data.imageUrl,
      }
    });
    res.json({ message: 'Avatar created', avatarId: avatar.id });
  } catch (e) {
    res.status(500).json({ message: 'Error creating avatar' });
  }
}); 

router.post('/map', adminMiddleware, async (req, res) => {
  const parsedData = CreateMapSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Invalid data' });
    return;
  }
  try {
    const [height, width] = parsedData.data.dimensions.split('x');

    const map = await client.map.create({
      data: {
        name: parsedData.data.name,
        imageUrl: parsedData.data.imageUrl,
        height,
        width,
      }
    });
    const elementsWithMapId = parsedData.data.elements.map(element => ({ ...element, mapId: map.id }));
    await client.mapElements.createMany({
      data: elementsWithMapId,
    });

    res.json({ message: 'Map created', mapId: map.id });
  } catch (e) {
    res.status(500).json({ message: 'Error creating map' });
  }
});

router.delete('/space-element', userMiddleware, async (req, res) => {
  console.log(req.body.spaceId)
  try {
    // 1. Check if the space exists
    const space = await client.space.findUnique({ where : { id: req.body.spaceId }});
    if (!space) {
      res.status(404).json({ message: 'Space not found hello' });
      return;
    }
    // 2. Check if the element in the space with the given ELEMENT_ID_IN_SPACE exists
    const element = await client.spaceElements.findUnique({ where: { id: req.body.elementId } });
    if (!element) {
      res.status(404).json({ message: 'Element not found' });
      return;
    }

    await client.spaceElements.delete({
      where: {
        id: req.body.elementId,
      }
    });
    res.json({ message: 'SpaceElement deleted' });
  } catch (e) {
    console.log(e)
    res.status(500).json({ message: 'Internal server error' })
  }
})  

router.use('/user', userRouter);
router.use('/space', spaceRouter);
router.use('/admin', adminRouter);
