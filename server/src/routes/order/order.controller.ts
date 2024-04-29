import { Router } from 'express'
import { orderEntities } from '@services/order/order.service'

const orderRouter = Router()

orderRouter.post('/order', async (req, res, next) => {
  const { entity } = req.query
  const { ids } = req.body
  try {
    await orderEntities(ids, entity as string)
    return res.status(200).json()
  } catch (err) {
    next(err)
  }
})

export default orderRouter
