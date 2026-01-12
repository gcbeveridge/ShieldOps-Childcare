import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db";
import { siteUsers, sites } from "@shared/schema";
import { eq } from "drizzle-orm";

const JWT_SECRET = process.env.JWT_KEY || "";

export interface JwtPayload {
  userId: string;
  orgId: string;
  email: string;
  role?: string;
  iat?: number;
  exp?: number;
}

export interface JwtUserContext {
  id: string;
  orgId: string;
  email: string;
  role: string | null;
  scopeType: "CORPORATE" | "SITE" | null;
  scopeSiteId: string | null;
  authMethod: "jwt";
}

declare global {
  namespace Express {
    interface Request {
      jwtUser?: JwtUserContext;
    }
  }
}

export const jwtAuthenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "No token provided" });
      return;
    }

    const token = authHeader.substring(7);

    if (!JWT_SECRET) {
      console.error("JWT_KEY environment variable not set");
      res.status(500).json({ error: "Server configuration error" });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;

    const [user] = await db
      .select()
      .from(siteUsers)
      .where(eq(siteUsers.id, decoded.userId));

    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    if (user.status !== "active") {
      res.status(403).json({ error: "Account is not active" });
      return;
    }

    const isCorporateRole = ["corporate_admin", "corporate_viewer"].includes(
      user.role || ""
    );

    req.jwtUser = {
      id: user.id,
      orgId: user.organizationId,
      email: user.email || "",
      role: user.role,
      scopeType: isCorporateRole ? "CORPORATE" : "SITE",
      scopeSiteId: user.siteId,
      authMethod: "jwt",
    };

    next();
  } catch (error) {
    console.error("JWT authentication error:", error);

    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: "Invalid token" });
      return;
    }
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: "Token expired" });
      return;
    }

    res.status(500).json({ error: "Authentication failed" });
  }
};

export const verifyJwtOrganizationAccess = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { orgId } = req.params;

  if (!orgId) {
    res.status(400).json({ error: "Organization ID required" });
    return;
  }

  if (!req.jwtUser) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  if (req.jwtUser.orgId !== orgId) {
    res.status(404).json({ error: "Organization not found" });
    return;
  }

  next();
};

export const verifyJwtSiteAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { siteId } = req.params;

    if (!siteId) {
      res.status(400).json({ error: "Site ID required" });
      return;
    }

    if (!req.jwtUser) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const [site] = await db.select().from(sites).where(eq(sites.id, siteId));

    if (!site) {
      res.status(404).json({ error: "Site not found" });
      return;
    }

    if (site.organizationId !== req.jwtUser.orgId) {
      res.status(404).json({ error: "Site not found" });
      return;
    }

    if (
      req.jwtUser.scopeType === "SITE" &&
      req.jwtUser.scopeSiteId !== siteId
    ) {
      res.status(404).json({ error: "Site not found" });
      return;
    }

    next();
  } catch (error) {
    console.error("Site access verification error:", error);
    res.status(500).json({ error: "Access verification failed" });
  }
};

export const requireJwtRole = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.jwtUser || !req.jwtUser.role) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (!allowedRoles.includes(req.jwtUser.role)) {
      res.status(403).json({
        error: "Insufficient permissions",
        required: allowedRoles,
        current: req.jwtUser.role,
      });
      return;
    }

    next();
  };
};

export const generateToken = (payload: Omit<JwtPayload, "iat" | "exp">): string => {
  if (!JWT_SECRET) {
    throw new Error("JWT_KEY environment variable not set");
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token: string): JwtPayload => {
  if (!JWT_SECRET) {
    throw new Error("JWT_KEY environment variable not set");
  }
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
};
