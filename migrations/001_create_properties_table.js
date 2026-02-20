/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  // Create ENUM type property_status
  pgm.createType('property_status', ['PENDING', 'APPROVED', 'REJECTED']);

  // Create properties table
  pgm.createTable('properties', {
    id: {
      type: 'uuid',
      primaryKey: true,
      notNull: true,
      default: pgm.func('gen_random_uuid()'),
    },
    owner_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    title: {
      type: 'text',
      notNull: true,
    },
    description: {
      type: 'text',
      notNull: true,
    },
    address: {
      type: 'text',
      notNull: true,
    },
    city: {
      type: 'text',
      notNull: true,
    },
    state: {
      type: 'text',
      notNull: true,
    },
    pincode: {
      type: 'text',
      notNull: true,
    },
    status: {
      type: 'property_status',
      notNull: true,
      default: 'PENDING',
    },
    approved_by: {
      type: 'uuid',
      notNull: false,
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
    approved_at: {
      type: 'timestamptz',
      notNull: false,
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
    deleted_at: {
      type: 'timestamptz',
      notNull: false,
    },
  });

  // Create indexes
  pgm.createIndex('properties', 'owner_id', {
    name: 'properties_owner_id_idx',
  });
  pgm.createIndex('properties', 'status', {
    name: 'properties_status_idx',
  });
  pgm.createIndex('properties', 'city', {
    name: 'properties_city_idx',
  });
  pgm.createIndex('properties', 'created_at', {
    name: 'properties_created_at_idx',
  });
};

exports.down = (pgm) => {
  // Drop properties table
  pgm.dropTable('properties');

  // Drop property_status type
  pgm.dropType('property_status');
};
