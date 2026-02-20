/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  // Create ENUM type user_role
  pgm.createType('user_role', ['OWNER', 'TENANT', 'ADMIN', 'MANAGER']);

  // Create users table
  pgm.createTable('users', {
    id: {
      type: 'uuid',
      primaryKey: true,
      notNull: true,
      default: pgm.func('gen_random_uuid()'),
    },
    mobile: {
      type: 'text',
      notNull: true,
      unique: true,
    },
    role: {
      type: 'user_role',
      notNull: true,
      default: 'TENANT',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    deleted_at: {
      type: 'timestamptz',
      notNull: false,
    },
  });

  // Create index on mobile
  pgm.createIndex('users', 'mobile', {
    name: 'users_mobile_idx',
  });
};

exports.down = (pgm) => {
  // Drop users table
  pgm.dropTable('users');

  // Drop user_role type
  pgm.dropType('user_role');
};
