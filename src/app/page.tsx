import Link from 'next/link';
import { Guitar, Piano, Music2, Drum, Award, BookOpen, MessageCircle, Users, ArrowRight, Play } from 'lucide-react';

export default function Home() {
  const instruments = [
    {
      name: '吉他',
      description: '从零基础到精通，掌握民谣、指弹、电吉他多种风格',
      icon: Guitar,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=acoustic%20guitar%20on%20wooden%20background&image_size=square',
      color: 'from-amber-500 to-orange-600',
    },
    {
      name: '钢琴',
      description: '古典与流行兼备，系统化学习钢琴演奏技巧',
      icon: Piano,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=grand%20piano%20in%20elegant%20room&image_size=square',
      color: 'from-indigo-500 to-purple-600',
    },
    {
      name: '小提琴',
      description: '优雅的弦乐之王，培养音乐感知与表达能力',
      icon: Music2,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=violin%20with%20bow%20on%20sheet%20music&image_size=square',
      color: 'from-pink-500 to-rose-600',
    },
    {
      name: '架子鼓',
      description: '节奏的灵魂，释放激情，打造强大的节奏感',
      icon: Drum,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=drum%20kit%20professional%20set&image_size=square',
      color: 'from-emerald-500 to-teal-600',
    },
  ];

  const features = [
    {
      icon: Award,
      title: '名师授课',
      description: '邀请音乐学院教授及资深演奏家担任讲师，专业水准有保障',
      color: 'bg-amber-100 text-amber-600',
    },
    {
      icon: BookOpen,
      title: '系统课程',
      description: '从入门到进阶的完整课程体系，循序渐进，稳步提升',
      color: 'bg-indigo-100 text-indigo-600',
    },
    {
      icon: MessageCircle,
      title: '作业批改',
      description: '一对一视频作业点评，针对性指导，快速纠正问题',
      color: 'bg-pink-100 text-pink-600',
    },
    {
      icon: Users,
      title: '社区交流',
      description: '与志同道合的音乐爱好者交流分享，共同进步',
      color: 'bg-emerald-100 text-emerald-600',
    },
  ];

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-pink-50">
        <div className="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div className="container-custom section-padding relative">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full border border-gray-200 mb-8">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-sm text-gray-600">已有 10,000+ 学员加入学习</span>
            </div>
            
            <h1 className="heading-xl mb-6">
              开启你的
              <span className="text-gradient"> 音乐之旅</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
              专业的在线乐器教学平台，汇聚行业顶尖教师，提供系统化的音乐课程，
              让每一个音乐爱好者都能轻松学音乐
            </p>
            
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/courses" className="btn-primary btn-lg">
                浏览全部课程
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/register" className="btn-secondary btn-lg">
                <Play className="w-5 h-5" />
                免费试学
              </Link>
            </div>
            
            <div className="mt-16 flex flex-wrap justify-center gap-8 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                  <Award className="w-5 h-5 text-indigo-600" />
                </div>
                <span>100+ 专业讲师</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-pink-600" />
                </div>
                <span>500+ 精品课程</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                  <Users className="w-5 h-5 text-emerald-600" />
                </div>
                <span>98% 好评率</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-padding bg-white">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="heading-lg mb-4">选择你喜欢的乐器</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              我们提供多种乐器的专业课程，无论你是零基础还是有一定基础，都能找到适合自己的学习路径
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {instruments.map((instrument) => (
              <Link
                key={instrument.name}
                href="/courses"
                className="card card-hover overflow-hidden group"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={instrument.image}
                    alt={instrument.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  <div className={`absolute top-4 left-4 w-12 h-12 rounded-xl bg-gradient-to-br ${instrument.color} flex items-center justify-center`}>
                    <instrument.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {instrument.name}
                  </h3>
                  <p className="text-gray-500 text-sm mb-4">
                    {instrument.description}
                  </p>
                  <span className="inline-flex items-center gap-1 text-indigo-600 font-medium text-sm group-hover:gap-2 transition-all">
                    查看课程
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-padding bg-gray-50">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="heading-lg mb-4">为什么选择乐艺在线</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              我们致力于提供最优质的在线音乐教育体验，让学习音乐变得更简单、更高效
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="card p-8 text-center">
                <div className={`w-16 h-16 rounded-2xl ${feature.color} flex items-center justify-center mx-auto mb-6`}>
                  <feature.icon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-padding bg-gradient-to-br from-indigo-600 to-purple-700">
        <div className="container-custom text-center">
          <h2 className="heading-lg text-white mb-6">
            准备好开始你的音乐之旅了吗？
          </h2>
          <p className="text-indigo-100 text-lg mb-10 max-w-2xl mx-auto">
            现在注册即可获得免费试学课程，体验专业的音乐教学服务
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/register" className="btn bg-white text-indigo-600 hover:bg-gray-100 btn-lg">
              立即免费注册
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/courses" className="btn bg-transparent text-white border-2 border-white/50 hover:bg-white/10 btn-lg">
              了解更多
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
