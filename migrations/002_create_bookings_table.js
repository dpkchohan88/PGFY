/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  // Create ENUM type booking_status
  pgm.createType('booking_status', ['PENDING', 'CONFIRMED', 'CANCELLED']);

  // Create bookings table
  pgm.createTable('bookings', {
    id: {
      type: 'uuid',
      primaryKey: true,
      notNull: true,
      default: pgm.func('gen_random_uuid()'),
    },
    property_id: {
      type: 'uuid',
      notNull: true,
      references: 'properties(id)',
      onDelete: 'CASCADE',
    },
    tenant_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    start_date: {
      type: 'date',
      notNull: true,
    },
    end_date: {
      type: 'date',
      notNull: true,
    },
    total_price: {
      type: 'numeric(10,2)',
      notNull: true,
    },
    status: {
      type: 'booking_status',
      notNull: true,
      default: 'PENDING',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  // Indexes
  pgm.createIndex('bookings', 'property_id', {
    name: 'bookings_property_id_idx',
  });
  pgm.createIndex('bookings', 'tenant_id', {
    name: 'bookings_tenant_id_idx',
  });
  pgm.createIndex('bookings', 'status', {
    name: 'bookings_status_idx',
  });
};

exports.down = (pgm) => {
  pgm.dropTable('bookings');
  pgm.dropType('booking_status');
};

