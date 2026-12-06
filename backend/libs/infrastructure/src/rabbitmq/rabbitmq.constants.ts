export const RABBITMQ_CONSTANTS = {
  EXCHANGE: 'app.events',
  NOTIFICATIONS: {
    QUEUE: 'notifications.queue',
    TOPICS: {
      ALL: 'notifications.#',
      EVENT_PATTERN: {
        SEND_WELCOME_EMAIL: 'notifications.send.welcome.email',
        SEND_ORDER_CONFIRMATION_EMAIL:
          'notifications.send.order.confirmation.email',
        SEND_PASSWORD_RESET_EMAIL: 'notifications.send.password.reset.email',
      },
      MESSAGE_PATTERN: {},
    },
  },
  ORDERS: {
    QUEUE: 'orders.queue',
    TOPICS: {
      ALL: 'orders.#',
      EVENT_PATTERN: {
        CREATE_ORDER_FROM_STRIPE_SESSION:
          'orders.create.order.from.stripe.session',
      },
      MESSAGE_PATTERN: {},
    },
  },
} as const;
