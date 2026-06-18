-- ============================================================
-- Quetxal TV — Subscription & FX Service
-- Migración inicial — 001_init.sql
-- ============================================================

-- ── 1. TABLAS PRINCIPALES ───────────────────────────────────

CREATE TABLE IF NOT EXISTS plans (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(50)    NOT NULL,               -- Básico, Estándar, Premium
    description   TEXT,
    price_usd     NUMERIC(10,2)  NOT NULL,
    max_profiles  INTEGER        NOT NULL DEFAULT 1,
    video_quality VARCHAR(10),                           -- SD, HD, 4K
    is_active     BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id          SERIAL PRIMARY KEY,
    account_id  INTEGER        NOT NULL,                 -- Referencia LÓGICA al Auth Service (sin FK física)
    plan_id     INTEGER        NOT NULL REFERENCES plans(id),
    status      VARCHAR(20)    NOT NULL CHECK (status IN ('ACTIVE', 'CANCELLED', 'EXPIRED')),
    start_date  TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_date    TIMESTAMP,
    created_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_account ON subscriptions(account_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status  ON subscriptions(status);

CREATE TABLE IF NOT EXISTS payments (
    id              SERIAL PRIMARY KEY,
    subscription_id INTEGER        NOT NULL REFERENCES subscriptions(id),
    amount_usd      NUMERIC(10,2)  NOT NULL,
    amount_local    NUMERIC(10,2)  NOT NULL,
    currency_code   VARCHAR(3)     NOT NULL,             -- GTQ, MXN, USD
    exchange_rate   NUMERIC(10,6)  NOT NULL,
    status          VARCHAR(20)    NOT NULL CHECK (status IN ('COMPLETED', 'FAILED', 'PENDING')),
    paid_at         TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscription_history (
    id               SERIAL PRIMARY KEY,
    subscription_id  INTEGER        NOT NULL REFERENCES subscriptions(id),
    account_id       INTEGER        NOT NULL,            -- Referencia LÓGICA al Auth Service (sin FK física)
    previous_plan_id INTEGER        REFERENCES plans(id),-- NULL si es primera suscripción
    new_plan_id      INTEGER        NOT NULL REFERENCES plans(id),
    action           VARCHAR(20)    NOT NULL CHECK (action IN ('SUBSCRIBED', 'UPGRADED', 'DOWNGRADED', 'CANCELLED')),
    changed_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    reason           TEXT
);

CREATE TABLE IF NOT EXISTS currencies (
    id        SERIAL PRIMARY KEY,
    code      VARCHAR(3)   NOT NULL UNIQUE,              -- GTQ, MXN, COP, USD
    name      VARCHAR(50)  NOT NULL,
    symbol    VARCHAR(5),
    is_active BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS exchange_rate_fallback (
    id            SERIAL PRIMARY KEY,
    from_currency VARCHAR(3)     NOT NULL,
    to_currency   VARCHAR(3)     NOT NULL,
    rate          NUMERIC(10,6)  NOT NULL,
    source        VARCHAR(50),
    recorded_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fx_fallback_pair ON exchange_rate_fallback(from_currency, to_currency);

-- Llenada automáticamente por triggers — no insertar manualmente
CREATE TABLE IF NOT EXISTS subscription_audit_log (
    id          SERIAL PRIMARY KEY,
    table_name  VARCHAR(50)  NOT NULL,
    record_id   INTEGER      NOT NULL,
    action      VARCHAR(10)  NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_values  JSONB,                                   -- NULL en INSERT
    new_values  JSONB,                                   -- NULL en DELETE
    changed_by  INTEGER,                                 -- account_id lógico
    changed_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- ── 2. FUNCIÓN ──────────────────────────────────────────────
-- fn_calculate_local_price
-- Usada por FX Service para convertir precios USD a moneda local
-- Corresponde a: CU-06, RF-15

CREATE OR REPLACE FUNCTION fn_calculate_local_price(
    price_usd     NUMERIC,
    exchange_rate NUMERIC
)
RETURNS NUMERIC AS $$
BEGIN
    RETURN ROUND(price_usd * exchange_rate, 2);
END;
$$ LANGUAGE plpgsql;

-- ── 3. VISTAS ───────────────────────────────────────────────

-- vw_plan_catalog
-- Usada por: gRPC ListPlans → CU-01
CREATE OR REPLACE VIEW vw_plan_catalog AS
SELECT
    id,
    name,
    description,
    price_usd,
    max_profiles,
    video_quality
FROM plans
WHERE is_active = TRUE
ORDER BY price_usd ASC;

-- vw_current_subscription_by_account
-- Usada por: gRPC GetCurrentSubscription → CU-05
CREATE OR REPLACE VIEW vw_current_subscription_by_account AS
SELECT
    s.id            AS subscription_id,
    s.account_id,
    s.status,
    s.start_date,
    s.end_date,
    p.id            AS plan_id,
    p.name          AS plan_name,
    p.price_usd,
    p.max_profiles,
    p.video_quality
FROM subscriptions s
JOIN plans p ON s.plan_id = p.id
WHERE s.status = 'ACTIVE';

-- ── 4. PROCEDIMIENTO ALMACENADO ─────────────────────────────
-- sp_register_subscription
-- Transacción atómica: crea suscripción + pago + historial en un solo paso
-- Usada por: gRPC SubscribeToPlan → CU-02

CREATE OR REPLACE PROCEDURE sp_register_subscription(
    p_account_id    INTEGER,
    p_plan_id       INTEGER,
    p_amount_usd    NUMERIC,
    p_amount_local  NUMERIC,
    p_currency_code VARCHAR,
    p_exchange_rate NUMERIC
)
LANGUAGE plpgsql AS $$
DECLARE
    v_subscription_id INTEGER;
BEGIN
    -- 1. Crear la suscripción
    INSERT INTO subscriptions (account_id, plan_id, status, end_date)
    VALUES (p_account_id, p_plan_id, 'ACTIVE', CURRENT_TIMESTAMP + INTERVAL '1 month')
    RETURNING id INTO v_subscription_id;

    -- 2. Registrar pago simulado
    INSERT INTO payments (
        subscription_id, amount_usd, amount_local,
        currency_code, exchange_rate, status
    )
    VALUES (
        v_subscription_id, p_amount_usd, p_amount_local,
        p_currency_code, p_exchange_rate, 'COMPLETED'
    );

    -- 3. Registrar en historial (primera suscripción → previous_plan_id NULL)
    INSERT INTO subscription_history (
        subscription_id, account_id, previous_plan_id, new_plan_id, action
    )
    VALUES (
        v_subscription_id, p_account_id, NULL, p_plan_id, 'SUBSCRIBED'
    );

    -- COMMIT implícito al finalizar sin errores
    -- Si algo falla, el ROLLBACK es automático
END;
$$;

-- ── 5. TRIGGERS ─────────────────────────────────────────────

-- Función del trigger de auditoría
-- Registra INSERT y UPDATE en subscription_audit_log automáticamente
CREATE OR REPLACE FUNCTION trg_after_subscription_change_fn()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO subscription_audit_log (
            table_name, record_id, action, old_values, new_values
        )
        VALUES (
            TG_TABLE_NAME, NEW.id, TG_OP,
            NULL,
            row_to_json(NEW)::jsonb
        );

    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO subscription_audit_log (
            table_name, record_id, action, old_values, new_values
        )
        VALUES (
            TG_TABLE_NAME, NEW.id, TG_OP,
            row_to_json(OLD)::jsonb,
            row_to_json(NEW)::jsonb
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger aplicado a subscriptions
-- Cubre: cambio de status (ACTIVE → CANCELLED), cambio de plan
DROP TRIGGER IF EXISTS trg_after_subscription_change ON subscriptions;
CREATE TRIGGER trg_after_subscription_change
AFTER INSERT OR UPDATE ON subscriptions
FOR EACH ROW EXECUTE FUNCTION trg_after_subscription_change_fn();

-- ── 6. DATOS INICIALES ──────────────────────────────────────

-- Planes base de Quetxal TV
INSERT INTO plans (name, description, price_usd, max_profiles, video_quality)
SELECT 'Básico', 'Acceso a catálogo completo en calidad SD. 1 perfil.', 5.99, 1, 'SD'
WHERE NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Básico');

INSERT INTO plans (name, description, price_usd, max_profiles, video_quality)
SELECT 'Estándar', 'Acceso a catálogo completo en calidad HD. Hasta 3 perfiles.', 10.99, 3, 'HD'
WHERE NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Estándar');

INSERT INTO plans (name, description, price_usd, max_profiles, video_quality)
SELECT 'Premium', 'Acceso a catálogo completo en calidad 4K. Hasta 5 perfiles.', 15.99, 5, '4K'
WHERE NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Premium');

-- Monedas soportadas
INSERT INTO currencies (code, name, symbol) VALUES
('USD', 'US Dollar',            '$'),
('GTQ', 'Quetzal guatemalteco', 'Q'),
('MXN', 'Peso mexicano',        '$'),
('COP', 'Peso colombiano',      '$')
ON CONFLICT (code) DO NOTHING;

-- Tasas de cambio fallback iniciales (por si Redis y API externa fallan)
INSERT INTO exchange_rate_fallback (from_currency, to_currency, rate, source)
SELECT 'USD', 'GTQ', 7.750000, 'seed_data'
WHERE NOT EXISTS (
    SELECT 1 FROM exchange_rate_fallback
    WHERE from_currency = 'USD' AND to_currency = 'GTQ' AND source = 'seed_data'
);

INSERT INTO exchange_rate_fallback (from_currency, to_currency, rate, source)
SELECT 'USD', 'MXN', 17.150000, 'seed_data'
WHERE NOT EXISTS (
    SELECT 1 FROM exchange_rate_fallback
    WHERE from_currency = 'USD' AND to_currency = 'MXN' AND source = 'seed_data'
);

INSERT INTO exchange_rate_fallback (from_currency, to_currency, rate, source)
SELECT 'USD', 'COP', 3950.000000, 'seed_data'
WHERE NOT EXISTS (
    SELECT 1 FROM exchange_rate_fallback
    WHERE from_currency = 'USD' AND to_currency = 'COP' AND source = 'seed_data'
);
