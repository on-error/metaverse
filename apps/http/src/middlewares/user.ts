import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export const userMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const header = req.header('Authorization');
    if (!header) {
      res.status(401).json({ message: 'Unauthorised' });
      return;
    }
    const token = header.split(' ')[1];
    if (!token) {
      res.status(401).json({ message: 'Unauthorised' });
      return;
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret_key") as { userId: string, role: "admin" | "user" };
    req.userId = decoded.userId;
    next();
  } catch (e) {
    console.log(e)
  }
}
