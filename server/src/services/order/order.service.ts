import prismaClient from '../../../prisma/client'

export async function orderEntities(ids: string[], entity: string) {
  if (!['warehouse', 'user', 'department', 'clientCompany'].includes(entity as string)) {
    throw new Error('Wrong query param value')
  }
  await prismaClient.$transaction(
    ids.map((id, i) => {
      return (prismaClient as any)[entity].update({
        where: { id },
        data: { order: i + 1 }
      })
    })
  )
}
