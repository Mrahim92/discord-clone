import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// Get all servers the user is a member of
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const memberships = await prisma.serverMember.findMany({
      where: { userId: req.userId },
      include: {
        server: {
          include: {
            channels: { orderBy: { createdAt: 'asc' } },
            _count: { select: { members: true } },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    const servers = memberships.map((m) => ({
      ...m.server,
      role: m.role,
      memberCount: m.server._count.members,
    }));

    res.json(servers);
  } catch (error) {
    console.error('Get servers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a server
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Server name is required' });
      return;
    }

    const server = await prisma.server.create({
      data: {
        name,
        ownerId: req.userId!,
        channels: {
          create: [
            { name: 'general', type: 'TEXT' },
            { name: 'General', type: 'VOICE' },
          ],
        },
        members: {
          create: { userId: req.userId!, role: 'OWNER' },
        },
      },
      include: {
        channels: { orderBy: { createdAt: 'asc' } },
        _count: { select: { members: true } },
      },
    });

    res.status(201).json({ ...server, role: 'OWNER', memberCount: server._count.members });
  } catch (error) {
    console.error('Create server error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Join a server by invite code
router.post('/join', async (req: AuthRequest, res: Response) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) {
      res.status(400).json({ error: 'Invite code is required' });
      return;
    }

    const server = await prisma.server.findUnique({
      where: { inviteCode },
      include: { channels: { orderBy: { createdAt: 'asc' } }, _count: { select: { members: true } } },
    });

    if (!server) {
      res.status(404).json({ error: 'Invalid invite code' });
      return;
    }

    const existingMember = await prisma.serverMember.findUnique({
      where: { userId_serverId: { userId: req.userId!, serverId: server.id } },
    });

    if (existingMember) {
      res.status(400).json({ error: 'Already a member of this server' });
      return;
    }

    await prisma.serverMember.create({
      data: { userId: req.userId!, serverId: server.id, role: 'MEMBER' },
    });

    res.json({ ...server, role: 'MEMBER', memberCount: server._count.members + 1 });
  } catch (error) {
    console.error('Join server error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get server members
router.get('/:serverId/members', async (req: AuthRequest, res: Response) => {
  try {
    const serverId = req.params.serverId as string;

    const members = await prisma.serverMember.findMany({
      where: { serverId },
      include: {
        user: {
          select: { id: true, username: true, avatarUrl: true, status: true },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    res.json(members);
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
