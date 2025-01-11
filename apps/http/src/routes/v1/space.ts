import Router from 'express';
import { userMiddleware } from '../../middlewares/user';
import { AddElementToSpaceSchema, CreateSpaceSchema } from '../../types';
import client from '@repo/db/client';

export const spaceRouter = Router();

spaceRouter.post('', userMiddleware, async (req, res) => {
  const parsedData = CreateSpaceSchema.safeParse(req.body);
  if (!parsedData.success) {
    res.status(400).json({ message: 'Validation failed' });
    return;
  }
  try {
    const [height, width] = (parsedData.data?.dimensions || '').split('x');
    if (!parsedData.data?.mapId) {
      const space = await client.space.create({
        data: {
          name: parsedData.data?.name || '',
          creatorId: req.userId,
          height,
          width,
        },
      });

      res.json({
        message: 'user space created successfully',
        spaceId: space.id,
      });
      return;
    }

    const map = await client.map.findUnique({
      where: {
        id: parsedData.data?.mapId,
      },
      select: {
        mapElements: true,
        height: true,
        width: true,
      }
    }); 

    if(!map) {
      res.json(404).json({ message: 'Map not found' });
      return;
    }

    // transaction here is created to avoid where if one of the queries fails, the other one will not be executed and the transaction will be rolled back
    const space = await client.$transaction(async () => {
      const space = await client.space.create({
        data: {
          name: parsedData.data?.name || '',
          creatorId: req.userId,
          height: map.height,
          width: map.width,
        },
      });

      await client.spaceElements.createMany({
        data: map.mapElements.map((element) => ({
          spaceId: space.id,
          elementId: element.elementId,
          x: element.x,
          y: element.y,
        })),
      });
      return space;
    });

    res.json({ message: 'user space created successfully', spaceId: space.id });
  } catch (e) {
    console.log(e);
    res.status(500).json({ message: 'Internal server error' });
  }
});

spaceRouter.delete('/:spaceId', userMiddleware, async (req, res) => {
  try {
    const space = await client.space.findUnique({
      where: {
        id: req.params.spaceId,
      },
    });
    if (!space) {
      res.status(404).json({ message: 'Space not found' });
      return;
    }
    if (space.creatorId !== req.userId) {
      res
        .status(403)
        .json({ message: 'You are not allowed to delete this space' });
    }
    await client.space.delete({
      where: {
        id: req.params.spaceId,
      },
    });
    res.json({ message: 'Space deleted successfully' });
  } catch (e) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

spaceRouter.get('', userMiddleware, async (req, res) => {
  try {
    const spaces = await client.space.findMany({
      where: {
        creatorId: req.userId,
      },
    });

    res.json(spaces);
  } catch (e) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

spaceRouter.get('/:spaceId', userMiddleware, async (req, res) => {
  try {
    const space = await client.space.findUnique({
      where: {
        id: req.params.spaceId,
      },
    });

    if (!space) {
      res.status(404).json({ message: 'Space not found' });
      return;
    }

    const spaceElements = await client.spaceElements.findMany({
      where: {
        spaceId: req.params.spaceId,
      },
      include: {
        element: true,
      },
    });

    const updatedElementsArr = spaceElements.map((el) => {
      const { elementId, spaceId, ...otherProps } = el;
      return otherProps;
    });

    res.json({
      name: space.name,
      dimension: `${space.width}x${space.height}`,
      mapId: space.mapId,
      elements: updatedElementsArr,
    });
  } catch (e) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

spaceRouter.post('/element', userMiddleware, async (req, res) => {
  try {
    const parsedData = AddElementToSpaceSchema.safeParse(req.body);
    if (!parsedData.success) {
      res.status(400).json({ message: 'Invalid data' });
      return;
    }
    const space = await client.space.findUnique({
      where: { id: parsedData.data.spaceId },
    });
    if (!space) {
      res.status(404).json({ message: 'Space not found' });
      return;
    }
    const element = await client.element.findUnique({
      where: { id: parsedData.data.elementId },
    });
    if (!element) {
      res.status(404).json({ message: 'Element not found' });
      return;
    }
    const spaceElement = await client.spaceElements.create({
      data: {
        spaceId: parsedData.data.spaceId,
        elementId: parsedData.data.elementId,
        x: parsedData.data.x,
        y: parsedData.data.y,
      },
    });

    res.json(spaceElement);
  } catch (e) {
    res.status(500).json({ message: 'Internal server error' });
  }
});
