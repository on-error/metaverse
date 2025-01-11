import z from 'zod';

export const SignUpSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters long'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  type: z.enum(['admin', 'user']),
});

export const SignInSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters long'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const UpdateAvatarSchema = z.object({
  avatarId: z.string(),
});

export const CreateSpaceSchema = z.object({
  name: z.string().min(5, 'Space name must be at least 5 characters long'),
  mapId: z.string().optional(),
  dimensions: z.string(),
});

export const AddElementToSpaceSchema = z.object({
  spaceId: z.string(),
  elementId: z.string(),
  x: z.string(),
  y: z.string(),
});

export const CreateElementSchema = z.object({
  name: z.string().min(5, 'Element name must be at least 5 characters long'),
  image: z.string(),
  height: z.number(),
  width: z.number(),
  static: z.boolean(),
});

export const UpdateElementSchema = z.object({
  imageUrl: z.string(),
});

export const CreateAvatarSchema = z.object({
  name: z.string().min(5, 'Avatar name must be at least 5 characters long'),
  imageUrl: z.string(),
});

export const CreateMapSchema = z.object({
  name: z.string().min(5, 'Map name must be at least 5 characters long'),
  imageUrl: z.string(),
  dimensions: z.string(),
  elements: z.array(
    z.object({ elementId: z.string(), x: z.string(), y: z.string() })
  ),
});

declare global {
  namespace Express {
    interface Request {
      userId: string;
      role: 'admin' | 'user';
    }
  }
}
