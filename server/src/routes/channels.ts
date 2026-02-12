import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// Create a channel in a server
router.post('/:serverId', async (req: AuthRequest, res: Response) => {
  try {
    const serverId = req.params.serverId as string;
    const { name, type } = req.body;

    if (!name) {
      res.status(400).json({ error: 'Channel name is required' });
      return;
    }

    // Verify the user is a member with permission
    const member = await prisma.serverMember.findUnique({
      where: { userId_serverId: { userId: req.userId!, serverId } },
    });

    if (!member || member.role === 'MEMBER') {
      res.status(403).json({ error: 'Only admins and owners can create channels' });
      return;
    }

    const channel = await prisma.channel.create({
      data: {
        name: name.toLowerCase().replace(/\s+/g, '-'),
        type: type === 'VOICE' ? 'VOICE' : 'TEXT',
        serverId,
      },
    });

    res.status(201).json(channel);
  } catch (error) {
    console.error('Create channel error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a channel
router.delete('/:channelId', async (req: AuthRequest, res: Response) => {
  try {
    const channelId = req.params.channelId as string;

    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      include: { server: true },
    });

    if (!channel) {
      res.status(404).json({ error: 'Channel not found' });
      return;
    }

    const member = await prisma.serverMember.findUnique({
      where: { userId_serverId: { userId: req.userId!, serverId: channel.serverId } },
    });

    if (!member || member.role === 'MEMBER') {
      res.status(403).json({ error: 'Only admins and owners can delete channels' });
      return;
    }

    await prisma.channel.delete({ where: { id: channelId } });
    res.json({ message: 'Channel deleted' });
  } catch (error) {
    console.error('Delete channel error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
