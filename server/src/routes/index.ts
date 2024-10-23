import { Router } from 'express'
import authMiddleware from '@middlewares/auth.middleware'
import userRouter from '@routes/user/user.controller'
import warehouseRouter from '@routes/warehouse/warehouse.controller'
import searchRouter from '@routes/search/search.controller'
import authenticateRouter from '@routes/authenticate/authenticate.controller'
import departmentRouter from '@routes/department/department.controller'
import locationRouter from '@routes/location/location.controller'
import palletRouter from '@routes/pallet/pallet.controller'
import storageObjectRouter from '@routes/storageObject/storageObject.controller'
import clientStorageObjectRouter from '@routes/clientStorageObject/clientStorageObject.controller'
import storageObjectTypeRouter from '@routes/storageObjectType/storageObjectType.controller'
import clientCompanyRouter from '@routes/clientCompany/clientCompany.controller'
import orderRouter from '@routes/order/order.controller'
import uploadRouter from '@routes/upload/upload.controller'
import userConfirmationRouter from '@routes/activate/activate.controller'
import changeLocationRouter from '@routes/changeLocation/changeLocation.controller'

const apiRouter = Router()
  .use(userConfirmationRouter)
  .use(authenticateRouter)
  .use(authMiddleware)
  .use(userRouter)
  .use(clientCompanyRouter)
  .use(storageObjectRouter)
  .use(clientStorageObjectRouter)
  .use(storageObjectTypeRouter)
  .use(warehouseRouter)
  .use(departmentRouter)
  .use(locationRouter)
  .use(palletRouter)
  .use(searchRouter)
  .use(orderRouter)
  .use(uploadRouter)
  .use(changeLocationRouter)

export default Router().use('/api', apiRouter)
