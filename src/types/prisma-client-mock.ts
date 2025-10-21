// Mock PrismaClient for when the real client cannot be generated
// This allows TypeScript compilation to succeed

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

  constructor() {
    this.user = this.createModel()
    this.contact = this.createModel()
    this.organisation = this.createModel()
    this.lead = this.createModel()
    this.note = this.createModel()
    this.consent = this.createModel()
    this.campaign = this.createModel()
    this.template = this.createModel()
    this.tag = this.createModel()
    this.list = this.createModel()
    this.subscription = this.createModel()
    this.message = this.createModel()
    this.event = this.createModel()
    this.inbox = this.createModel()
    this.thread = this.createModel()
    this.threadMessage = this.createModel()
    this.pipeline = this.createModel()
    this.stage = this.createModel()
  }

  private createModel() {
    return {
      findUnique: async () => null,
      findFirst: async () => null,
      findMany: async () => [],
      create: async () => null,
      update: async () => null,
      updateMany: async () => null,
      upsert: async () => null,
      delete: async () => null,
      deleteMany: async () => null,
      count: async () => 0,
    }
  }

  async $disconnect() {}
  async $connect() {}
}
