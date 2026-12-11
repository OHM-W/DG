CREATE TABLE IF NOT EXISTS public.tbl_dr_event (
    id bigint PRIMARY KEY,
    event_time timestamptz,
    equipment_id text,
    message_type text,
    event_type text,
    event_code text,
    event_message text,
    sent_time timestamptz,
    received_at timestamptz,
    source text,
    source_file text,
    level text,
    error_description text,
    troubleshooting_method text,
    error_master_source text,
    tool_no text,
    tool_diameter text,
    magazine_no text,
    spindle text,
    old_value text,
    new_value text,
    decode_status text,
    decoder_version text,
    decode_error text,
    raw_context_base64 text
);

CREATE INDEX IF NOT EXISTS idx_tbl_dr_event_equipment_time
    ON public.tbl_dr_event (equipment_id, event_time);

CREATE INDEX IF NOT EXISTS idx_tbl_dr_event_message_type_time
    ON public.tbl_dr_event (message_type, event_time);

COPY public.tbl_dr_event (
    id,
    event_time,
    equipment_id,
    message_type,
    event_type,
    event_code,
    event_message,
    sent_time,
    received_at,
    source,
    source_file,
    level,
    error_description,
    troubleshooting_method,
    error_master_source,
    tool_no,
    tool_diameter,
    magazine_no,
    spindle,
    old_value,
    new_value,
    decode_status,
    decoder_version,
    decode_error,
    raw_context_base64
)
FROM '/data/data-1788147262455.csv'
WITH (
    FORMAT csv,
    HEADER true,
    DELIMITER ',',
    QUOTE '"',
    NULL 'NULL'
);
