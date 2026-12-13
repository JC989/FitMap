import express from 'express'
import {
    getUsers,
    getUserById,
    updateUser,
    deleteUser
} from '../controllers/users.js'

import {
    requireAuth,
    requireRole,
    requireSelf
} from '../middleware/auth.js'

const router = express.Router()

router.get('/', requireAuth, requireRole('developer'), getUsers)

router.get('/:id', requireAuth, requireSelf, getUserById)

router.patch('/:id', requireAuth, requireSelf, updateUser)

router.delete('/:id', requireAuth, requireSelf, deleteUser)

export default router