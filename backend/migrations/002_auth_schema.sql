
BEGIN;

-- =====================================================
-- MLM FRANCHISEE MANAGEMENT SYSTEM
-- Migration: 002_auth_schema
-- Purpose: User profiles and role-based access control
-- =====================================================


-- =====================================================
-- 1. ROLES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.roles (

    id TEXT PRIMARY KEY,

    name TEXT NOT NULL UNIQUE,

    access TEXT[] NOT NULL DEFAULT '{}',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);


-- =====================================================
-- 2. USER PROFILES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.profiles (

    id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    name TEXT NOT NULL,

    role_id TEXT NOT NULL
        REFERENCES public.roles(id),

    access_mode TEXT NOT NULL DEFAULT 'role'
        CHECK (access_mode IN ('role', 'custom')),

    custom_access TEXT[] NOT NULL DEFAULT '{}',

    active BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);


-- =====================================================
-- 3. INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role_id
ON public.profiles(role_id);


-- =====================================================
-- 4. DEFAULT APPLICATION ROLES
-- Based on existing frontend AuthAccess enum
-- =====================================================

INSERT INTO public.roles (id, name, access)
VALUES (
    'owner',
    'System administrator',
    ARRAY[
        'dashboard.view',
        'franchisees.view',
        'franchisees.create',
        'franchisees.edit',
        'prospects.view',
        'prospects.create',
        'prospects.edit',
        'construction.view',
        'construction.create',
        'construction.edit',
        'billing.view',
        'invoices.view',
        'invoices.create',
        'invoices.edit',
        'orderRequests.view',
        'orderRequests.approve',
        'royalty.view',
        'royalty.edit',
        'orderPortal.view',
        'orderPortal.create',
        'inventory.view',
        'inventory.edit',
        'stockCheck.view',
        'stockCheck.create',
        'movementReport.view',
        'movementReport.export',
        'administration.view',
        'users.view',
        'users.create',
        'users.edit',
        'userAccess.manage'
    ]
)
ON CONFLICT (id) DO NOTHING;


-- Manager: Exclude administration permissions

INSERT INTO public.roles (id, name, access)
SELECT
    'manager',
    'Manager',
    ARRAY(
        SELECT permission
        FROM unnest(access) AS permission
        WHERE split_part(permission, '.', 1)
        NOT IN (
            'administration',
            'users',
            'userAccess'
        )
    )
FROM public.roles
WHERE id = 'owner'
ON CONFLICT (id) DO NOTHING;


-- Staff: Selected operational permissions

INSERT INTO public.roles (id, name, access)
VALUES (
    'staff',
    'Staff',
    ARRAY[
        'dashboard.view',
        'franchisees.view',
        'inventory.view',
        'stockCheck.view',
        'stockCheck.create',
        'movementReport.view'
    ]
)
ON CONFLICT (id) DO NOTHING;


-- =====================================================
-- 5. DATABASE SECURITY
-- =====================================================

ALTER TABLE public.roles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;


REVOKE ALL ON public.roles
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON public.profiles
FROM PUBLIC, anon, authenticated, service_role;


-- Initial backend read access only.
-- Write permissions will be added when required.

GRANT SELECT ON public.roles
TO service_role;

GRANT SELECT ON public.profiles
TO service_role;


COMMIT;
