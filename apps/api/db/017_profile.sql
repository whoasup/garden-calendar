ALTER TABLE owner ADD COLUMN profile_settings jsonb NOT NULL DEFAULT
 '{"displayName":"","bio":"","discoverable":false,"showName":false,"showBio":false,"showJoined":false}'::jsonb;
