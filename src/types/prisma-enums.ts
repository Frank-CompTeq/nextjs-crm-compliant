// Temporary enum definitions for when Prisma client cannot be generated
// These should match the enums in prisma/schema.postgresql.prisma

export enum Role {
  ADMIN = "ADMIN",
  USER = "USER",
  VIEWER = "VIEWER",
}

export enum SubscriptionStatus {
  SUBSCRIBED = "SUBSCRIBED",
  UNSUBSCRIBED = "UNSUBSCRIBED",
  SUPPRESSED = "SUPPRESSED",
}

export enum MessageStatus {
  QUEUED = "QUEUED",
  SENT = "SENT",
  DELIVERED = "DELIVERED",
  OPEN = "OPEN",
  CLICK = "CLICK",
  BOUNCE = "BOUNCE",
  COMPLAINT = "COMPLAINT",
  UNSUB = "UNSUB",
}

export enum ConsentMode {
  EXPRESS = "EXPRESS",
  IMPLICIT = "IMPLICIT",
}

export enum ThreadDirection {
  IN = "IN",
  OUT = "OUT",
}
