import React, { useState } from "react";
import {
  X,
  Key,
  Loader2,
  Wallet,
  TrendingUp,
  PiggyBank,
  Eye,
  EyeOff,
  Send,
  Megaphone,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "../../store/useStore";
import { apiService } from "../../services/apiService";
import { CoinIcon } from "../CoinIcon";
import wechatIcon from "../../assets/wechat.svg";

interface SettingsModalProps {
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const { settings, setSettings } = useStore();
  const [balance, setBalance] = useState<{
    total: number;
    used: number;
    remaining: number;
  } | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [adminAnnouncement, setAdminAnnouncement] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const ADMIN_KEY = "sk-NKcbwFNH4538gDGAqC0anaJLp1NynTDK1QcZj2r6ADIcskkj";

  const isAdmin = settings.apiKey === ADMIN_KEY;

  const handleCheckBalance = async () => {
    if (!settings.apiKey) {
      setError("请先输入 API Key");
      return;
    }

    setIsChecking(true);
    setError(null);
    setBalance(null);

    try {
      const res = await apiService.checkBalance(settings.apiKey);
      if (res) {
        setBalance(res);
      } else {
        setError("查询成功，但未能解析额度数据");
      }
    } catch (err: any) {
      setError(err.message || "查询失败");
    } finally {
      setIsChecking(false);
    }
  };

  const handlePublishAnnouncement = async () => {
    if (!adminAnnouncement.trim()) {
      toast.error("公告内容不能为空（或者输入空格清空当前公告）");
    }
    setIsPublishing(true);
    try {
      const success = await apiService.publishAnnouncement(
        adminAnnouncement,
        settings.apiKey,
      );
      if (success) {
        toast.success(
          adminAnnouncement.trim() ? "公告发布成功！" : "系统公告已清空！",
        );
        if (!adminAnnouncement.trim()) {
          setAdminAnnouncement("");
        }
      } else {
        toast.error("公告发布失败，请检查网络或后端的写入权限");
      }
    } catch {
      toast.error("公告发布发生异常");
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 dark:bg-black/90 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Content */}
      <div className="relative w-full max-w-2xl bg-banana-sidebar border border-banana-border rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-8 sm:right-8 text-banana-secondary hover:text-banana-text transition-colors"
        >
          <X size={24} className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-8 sm:mb-10 text-banana-text">
          API 设置
        </h2>

        <div className="space-y-6 overflow-y-auto flex-1 pr-2 scrollbar-hide">
          <div className="space-y-2">
            <label className="text-xs sm:text-[13px] font-bold tracking-widest text-banana-secondary ml-1 flex items-center gap-2 uppercase mb-1">
              <Key size={14} className="w-3 h-3 sm:w-[14px] sm:h-[14px]" />
              授权令牌 (API Key)
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={settings.apiKey}
                onChange={(e) => setSettings({ apiKey: e.target.value })}
                placeholder="sk-..."
                className="w-full bg-banana-item border border-banana-border p-3 sm:p-4 pr-12 rounded-xl text-banana-text font-mono text-xs sm:text-sm focus:border-banana-primary outline-none transition-all shadow-inner"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-banana-secondary hover:text-banana-text transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="flex flex-col gap-2 mt-2">
              <button
                onClick={handleCheckBalance}
                disabled={isChecking || !settings.apiKey}
                className="flex items-center justify-center gap-2 w-full py-3 bg-banana-item hover:bg-banana-border/50 text-banana-secondary hover:text-banana-text border border-banana-border rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isChecking ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CoinIcon size={16} />
                )}
                {isChecking ? "查询中..." : "查询可用额度"}
              </button>

              {/* Balance or Error Display */}
              {balance && (
                <div className="space-y-2 bg-black/5 dark:bg-black/30 p-4 rounded-xl border border-banana-border/50">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-banana-secondary flex items-center gap-2">
                      <Wallet size={14} />
                      总额度
                    </span>
                    <span className="font-medium flex items-center gap-1.5">
                      {Math.trunc(balance.total * 20)} <CoinIcon size={16} />
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-banana-secondary flex items-center gap-2">
                      <TrendingUp size={14} />
                      已用额度
                    </span>
                    <span className="font-medium text-orange-500 dark:text-orange-400 flex items-center gap-1.5">
                      {Math.trunc(balance.used * 20)} <CoinIcon size={16} />
                    </span>
                  </div>
                  <div className="h-px w-full bg-banana-border/50 my-2"></div>
                  <div className="flex justify-between items-center text-sm pb-1">
                    <span className="text-banana-secondary flex items-center gap-2">
                      <PiggyBank size={14} />
                      剩余额度
                    </span>
                    <span className="font-bold text-green-600 dark:text-green-400 flex items-center gap-1.5">
                      {Math.trunc(balance.remaining * 20)}{" "}
                      <CoinIcon size={16} />
                    </span>
                  </div>
                </div>
              )}
              {error && (
                <div className="text-sm text-red-400 bg-red-400/10 p-3 rounded-lg flex items-center gap-2 border border-red-400/20">
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* Admin Section: Global Announcement */}
          {isAdmin && (
            <div className="pt-6 border-t border-banana-border/50">
              <label className="text-xs sm:text-[13px] font-bold tracking-widest text-[#ff4b4b] ml-1 flex items-center gap-2 uppercase mb-4">
                <Megaphone
                  size={14}
                  className="w-3 h-3 sm:w-[14px] sm:h-[14px]"
                />
                管理员功能：发布全局公告
              </label>

              <div className="space-y-3">
                <textarea
                  value={adminAnnouncement}
                  onChange={(e) => setAdminAnnouncement(e.target.value)}
                  placeholder="在此输入你要发布给所有用户的公告内容。留空并点击发布即可撤销当前公告。"
                  className="w-full h-24 bg-banana-item border border-[#ff4b4b]/30 p-3 rounded-xl text-banana-text text-xs sm:text-sm focus:border-[#ff4b4b] outline-none transition-all shadow-inner resize-none"
                />
                <button
                  onClick={handlePublishAnnouncement}
                  disabled={isPublishing}
                  className="flex items-center justify-center gap-2 w-full py-3 bg-[#ff4b4b]/10 hover:bg-[#ff4b4b]/20 text-[#ff4b4b] font-bold border border-[#ff4b4b]/30 rounded-xl transition-all disabled:opacity-50"
                >
                  {isPublishing ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {isPublishing ? "发布中..." : "立即发布全局公告"}
                </button>
              </div>
            </div>
          )}

          <div className="pt-6">
            <button
              onClick={onClose}
              className="w-full py-4 bg-banana-primary text-black font-bold rounded-2xl hover:bg-opacity-90 active:scale-[0.98] transition-all"
            >
              保存并关闭
            </button>
          </div>
        </div>

        {/* Support Section */}
        <div className="mt-8 pt-6 border-t border-banana-border/40 flex flex-col items-center gap-3 shrink-0">
          <div className="flex items-center justify-center gap-2 text-banana-secondary text-sm">
            <HelpCircle size={16} />
            <span>技术支持：</span>
            <span className="font-medium text-banana-text flex items-center gap-1.5 bg-banana-item px-3 py-1 rounded-full border border-banana-border">
              <img src={wechatIcon} alt="WeChat" className="w-5 h-5 shrink-0" />
              lidaye0726
            </span>
          </div>
          <p className="text-[10px] font-mono text-banana-secondary opacity-40 uppercase tracking-[0.2em] mt-2">
            AIGC-CLUB
          </p>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
