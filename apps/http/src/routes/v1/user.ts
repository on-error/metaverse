import Router from "express";
import client from "@repo/db/client"
import { userMiddleware } from "../../middlewares/user";
import { UpdateAvatarSchema } from "../../types";

export const userRouter = Router();

userRouter.get('/avatars', async (req, res) => { 
  try {
    const avatars = await client.avatar.findMany() 
    res.json({ avatars });
  } catch (error) {
    console.log(error)
    res.status(500).json({ error: 'Internal Server Error' });
  }
})

userRouter.post('/avatar', userMiddleware, async (req, res) => {
  try {
    const parsedData = UpdateAvatarSchema.safeParse(req.body);
    if(!parsedData) {
      res.status(400).json({ message: 'Validation failed' });
      return;
    }

    await client.user.update({
      where: {
        id: req.userId
      },
      data: {
        avatarId: parsedData?.data?.avatarId
      }
    })
    res.json({ message: 'Avatar updated' });
  } catch (e) {
    res.status(500).json({ message: 'Intenal Server Error' });
  }
})

userRouter.get('/metadata', userMiddleware, async (req, res) => {
  try {
    const data = await client.user.findMany({
      select: {
        id: true,
        username: true,
        avatarId: true,
      }
    });

    res.json({ avatars: data })

  } catch (e) {
    res.status(500).json({ message: 'Intenal Server Error' });
  }
})
