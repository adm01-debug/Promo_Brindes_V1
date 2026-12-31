drop trigger if exists quote_request_events_loss_reason on site_private.quote_request_events;
drop function if exists site_private.assert_quote_loss_reason();
drop policy if exists quote_loss_reasons_read on site_private.quote_loss_reasons;
drop table if exists site_private.quote_loss_reasons;
