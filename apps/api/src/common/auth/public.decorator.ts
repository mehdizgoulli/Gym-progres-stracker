import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Opts a route out of the global JwtAuthGuard. Every use must be justifiable in review. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
