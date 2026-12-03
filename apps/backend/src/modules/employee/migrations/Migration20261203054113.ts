import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261203054113 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "employee" drop constraint if exists "employee_email_unique";`);
    this.addSql(`create table if not exists "employee" ("id" text not null, "email" text not null, "name" text not null, "phone" text null, "role" text not null, "status" text check ("status" in ('active', 'disabled')) not null default 'active', "user_id" text null, "last_active_at" timestamptz null, "can_edit_products" boolean not null default false, "can_manage_inventory" boolean not null default false, "can_view_orders" boolean not null default false, "can_manage_prices" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "employee_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_employee_email_unique" ON "employee" ("email") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_deleted_at" ON "employee" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "employee_activity" ("id" text not null, "method" text not null, "path" text not null, "summary" text not null, "employee_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "employee_activity_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_activity_employee_id" ON "employee_activity" ("employee_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_activity_deleted_at" ON "employee_activity" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "employee_category_access" ("id" text not null, "category_id" text not null, "employee_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "employee_category_access_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_category_access_employee_id" ON "employee_category_access" ("employee_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_category_access_deleted_at" ON "employee_category_access" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "employee_product_access" ("id" text not null, "product_id" text not null, "employee_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "employee_product_access_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_product_access_employee_id" ON "employee_product_access" ("employee_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_product_access_deleted_at" ON "employee_product_access" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "employee_activity" add constraint "employee_activity_employee_id_foreign" foreign key ("employee_id") references "employee" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "employee_category_access" add constraint "employee_category_access_employee_id_foreign" foreign key ("employee_id") references "employee" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "employee_product_access" add constraint "employee_product_access_employee_id_foreign" foreign key ("employee_id") references "employee" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "employee_activity" drop constraint if exists "employee_activity_employee_id_foreign";`);

    this.addSql(`alter table if exists "employee_category_access" drop constraint if exists "employee_category_access_employee_id_foreign";`);

    this.addSql(`alter table if exists "employee_product_access" drop constraint if exists "employee_product_access_employee_id_foreign";`);

    this.addSql(`drop table if exists "employee" cascade;`);

    this.addSql(`drop table if exists "employee_activity" cascade;`);

    this.addSql(`drop table if exists "employee_category_access" cascade;`);

    this.addSql(`drop table if exists "employee_product_access" cascade;`);
  }

}
