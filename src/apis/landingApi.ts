import { LoginStatusType } from "utils/loginUtils";

export const landingApiUrl = '/back/api/landing/stage';

export interface LandingStageProps { 
    stage: LoginStatusType;
}
