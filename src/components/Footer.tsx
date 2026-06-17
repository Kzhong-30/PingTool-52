import Link from 'next/link';
import { Music } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = [
    {
      title: '平台服务',
      links: [
        { href: '/courses', label: '全部课程' },
        { href: '/teachers', label: '名师团队' },
        { href: '/sheet-music', label: '乐谱下载' },
        { href: '/metronome', label: '节拍器' },
      ],
    },
    {
      title: '关于我们',
      links: [
        { href: '/about', label: '公司介绍' },
        { href: '/contact', label: '联系我们' },
        { href: '/join', label: '加入我们' },
        { href: '/faq', label: '常见问题' },
      ],
    },
    {
      title: '帮助支持',
      links: [
        { href: '/help', label: '帮助中心' },
        { href: '/privacy', label: '隐私政策' },
        { href: '/terms', label: '用户协议' },
        { href: '/feedback', label: '意见反馈' },
      ],
    },
  ];

  return (
    <footer className="bg-gray-50 border-t border-gray-100">
      <div className="container-custom py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-pink-500 rounded-xl flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">乐艺在线</span>
            </Link>
            <p className="text-gray-500 text-sm max-w-md mb-4">
              专业的在线乐器教学平台，汇聚行业顶尖教师，提供系统化的音乐课程，让每一个音乐爱好者都能轻松学音乐。
            </p>
            <p className="text-gray-400 text-sm">
              客服热线：400-888-8888
            </p>
          </div>

          {footerLinks.map((section) => (
            <div key={section.title}>
              <h3 className="font-semibold text-gray-900 mb-4">{section.title}</h3>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-gray-500 hover:text-indigo-600 text-sm transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 mt-10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm">
              © {currentYear} 乐艺在线. 保留所有权利.
            </p>
            <p className="text-gray-400 text-sm">
              京ICP备12345678号-1
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
