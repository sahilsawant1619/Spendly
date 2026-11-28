import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { FirebaseConfigValidationResult } from '../../firebase';

interface FirebaseConfigErrorScreenProps {
  validation: FirebaseConfigValidationResult;
}

export const FirebaseConfigErrorScreen: React.FC<FirebaseConfigErrorScreenProps> = ({
  validation,
}) => {
  const expectedEnvFile =
    validation.environment === 'production' ? '.env.production' : '.env.development';

  return (
    <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white dark:bg-[#151B17] rounded-2xl border border-[#EAECE8] dark:border-[#263029] p-6 space-y-4 shadow-sm">
        <div className="w-11 h-11 rounded-xl bg-[#FDF2F2] dark:bg-[#2F1A1D] flex items-center justify-center">
          <AlertTriangle className="w-5 h-5 text-[#DC2626] dark:text-[#F87171]" />
        </div>

        <div>
          <h1 className="font-display text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]">
            Firebase Configuration Required
          </h1>
          <p className="text-sm text-[#555F57] dark:text-[#A3B0A7] mt-1 leading-relaxed">
            Spendly cannot start in the <span className="font-semibold">{validation.environment}</span>{' '}
            environment because required Firebase configuration is missing or invalid. No fallback
            project was connected.
          </p>
        </div>

        {validation.mismatchError && (
          <div className="p-3 rounded-xl bg-[#FDF5F5] dark:bg-[#231517] border border-[#F3D1D3] dark:border-[#462025] text-xs text-[#DC2626] dark:text-[#F87171]">
            {validation.mismatchError}
          </div>
        )}

        {(validation.missingVars.length > 0 || validation.invalidVars.length > 0) && (
          <div className="p-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#EAECE8] dark:border-[#252E28] space-y-2 text-xs">
            {validation.missingVars.length > 0 && (
              <div>
                <p className="font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                  Missing variables ({expectedEnvFile}):
                </p>
                <p className="font-mono text-[#647067] dark:text-[#96A399] mt-1 break-words">
                  {validation.missingVars.join(', ')}
                </p>
              </div>
            )}
            {validation.invalidVars.length > 0 && (
              <div>
                <p className="font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                  Placeholder / invalid variables:
                </p>
                <p className="font-mono text-[#647067] dark:text-[#96A399] mt-1 break-words">
                  {validation.invalidVars.join(', ')}
                </p>
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-[#647067] dark:text-[#96A399] leading-relaxed">
          Provide valid <code className="font-mono">VITE_FIREBASE_*</code> environment variables in{' '}
          <code className="font-mono">{expectedEnvFile}</code> (or your deployment environment) and
          rebuild.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="w-full py-2.5 px-4 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry</span>
        </button>
      </div>
    </div>
  );
};
