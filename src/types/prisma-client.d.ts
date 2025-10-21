// Augment @prisma/client module to provide types when client is not generated
declare module '@prisma/client' {
  export class PrismaClient {
    user: any
    contact: any
    organisation: any
    lead: any
    note: any
    consent: any
    campaign: any
    template: any
    tag: any
    list: any
    subscription: any
    message: any
    event: any
    inbox: any
    thread: any
    threadMessage: any
    pipeline: any
    stage: any
    $disconnect(): Promise<void>
    $connect(): Promise<void>
    $transaction(arg: any): Promise<any>
  }
}
