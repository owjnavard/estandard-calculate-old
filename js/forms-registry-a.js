// ============================================
// فرم‌های بازرسی و استاندارد — بخش اول
// ۱) فرم درخواست بازرسی ایمنی آسانسورهای برقی
// ۲) فرم مشخصات فنی آسانسورهای برقی
// ============================================
(function () {
  const H = window.FORMS_H || (window.FORMS_H = {
    t: (key, label, fill) => ['t', key, label, typeof fill === 'string' ? { fill: fill } : (fill || undefined)],
    n: (key, label, fill) => ['n', key, label, typeof fill === 'string' ? { fill: fill } : (fill || undefined)],
    a: (key, label) => ['a', key, label],
    c: (key, label, options) => ['c', key, label, { options }],
    s: (key, label, options) => ['s', key, label, { options }],
    k: (key, label) => ['k', key, label]
  });
  const { t, n, a, c, s, k } = H;
  const today = 'today';

  window.FORMS_GROUP_A = [
    {
      id: 'form-inspection-request',
      title: 'فرم درخواست بازرسی ایمنی آسانسورهای برقی',
      org: 'سازمان ملی استاندارد ایران — اداره کل استاندارد استان تهران',
      desc: 'درخواست بازرسی ایمنی آسانسور برقی بر اساس دستورالعمل اجرایی ۱۳۱/۱۳۱/د و استاندارد ملی ایران ۶۳۰۳-۱',
      icon: 'clipboard-list',
      ref: 'دستورالعمل اجرایی ۱۳۱/۱۳۱/د — استاندارد ملی ایران ۶۳۰۳-۱',
      sections: [
        { title: 'اطلاعات پرونده', fields: [
          t('fileNo', 'شماره پرونده', 'elevator.fileNo'),
          t('date', 'تاریخ', today),
          t('inspectionCompany', 'شرکت بازرسی', 'profile.company'),
          c('inspectionRound', 'بازرسی', ['اولیه', 'دوره‌ای']),
          t('applicantName', 'نام متقاضی'),
          t('applicantNationalId', 'کد ملی / شناسه ملی متقاضی', 'elevator.nationalId')
        ] },
        { title: 'شرکت عرضه‌کننده آسانسور و مالک', fields: [
          t('supplierName', 'نام شرکت عرضه کننده آسانسور', 'elevator.companyName'),
          t('supplierAddress', 'آدرس شرکت عرضه کننده آسانسور'),
          t('supplierPhone', 'تلفن شرکت عرضه کننده آسانسور'),
          t('supplierFax', 'شماره فاکس'),
          t('ownerName', 'نام و شماره تلفن مالک'),
          t('buildingPermitNo', 'شماره پروانه ساختمان'),
          t('buildingPermitDate', 'تاریخ صدور پروانه ساختمان'),
          t('propertyPlaque', 'پلاک ثبتی ملک'),
          a('installAddress', 'آدرس محل نصب آسانسور (با کروکی دقیق در پشت صفحه)')
        ] },
        { title: 'مشخصات آسانسور', fields: [
          c('usage', 'کاربری', ['مسافربر', 'باربر - مسافربر']),
          c('doorType', 'نوع درب آسانسور', ['دستی', 'خودکار']),
          c('machineRoom', 'موتورخانه', ['دارد', 'ندارد']),
          n('floors', 'تعداد طبقات'),
          n('stops', 'تعداد توقف', 'elevator.stops'),
          n('persons', 'ظرفیت آسانسور (نفر)', 'elevator.persons'),
          n('capacityKg', 'ظرفیت آسانسور (کیلوگرم)', 'elevator.capacity')
        ] },
        { title: 'درخواست', note: 'مشخصات فنی آسانسور طبق جداول مورد نظر ارائه خواهد شد. تقاضا دارم بر اساس دستورالعمل اجرایی ۱۳۱/۱۳۱/د و استاندارد ملی ایران به شماره ۶۳۰۳-۱ نسبت به بازرسی از آسانسور به مشخصات فوق اقدام فرمایند.' },
        { title: 'امضاء', fields: [
          t('applicantSign', 'امضاء متقاضی'),
          t('coordPhone', 'تلفن هماهنگی')
        ] }
      ]
    },

    {
      id: 'form-tech-specs',
      title: 'فرم مشخصات فنی آسانسورهای برقی',
      org: 'شرکت بازرسی',
      desc: 'مشخصات فنی آسانسور برقی — ۱۵ بخش مطابق فرم شرکت بازرسی (صفحه ۱ و ۲)',
      icon: 'clipboard-check',
      ref: 'استاندارد ملی ۶۳۰۳-۱ — دستورالعمل اجرایی ۱۳۱/۱۳۱/د',
      sections: [
        { title: 'سربرگ', fields: [
          t('inspectionCompany', 'شرکت بازرسی', 'profile.company'),
          t('fileNo', 'شماره پرونده', 'elevator.fileNo'),
          t('date', 'تاریخ', today),
          t('nationalId', 'شناسه ملی آسانسور', 'elevator.nationalId')
        ] },
        { title: '۱- مشخصات عمومی آسانسور', fields: [
          c('usage', 'کاربری', ['مسافربر', 'باربر - مسافربر']),
          n('capacityKg', 'ظرفیت (کیلوگرم)', 'elevator.capacity'),
          n('capacityPersons', 'ظرفیت (نفر)', 'elevator.persons'),
          n('travel', 'طول حرکت (m)', 'elevator.travel'),
          n('speedSlow', 'سرعت کند (m/s)'),
          n('speedRated', 'سرعت تند (نامی) (m/s)', 'elevator.speed'),
          n('stops', 'تعداد توقف', 'elevator.stops'),
          t('installAddress', 'آدرس محل نصب', 'elevator.address'),
          t('propertyPlaque', 'پلاک ثبتی')
        ] },
        { title: '۲- درب طبقات', fields: [
          c('doorType', 'نوع درب', ['دستی', 'خودکار']),
          n('doorWidth', 'پهنای درب (cm)'),
          n('doorUsableHeight', 'ارتفاع مفید درب (cm)'),
          t('doorLockType', 'نوع قفل درب'),
          t('doorMaker', 'نام تولید کننده'),
          t('doorBrand', 'علامت تجاری'),
          t('doorGlassMaker', 'نام تولید کننده شیشه (در صورت شیشه‌ای بودن درب‌های کشویی)'),
          t('doorGlassSpec', 'نوع و ضخامت شیشه / لایه‌ها'),
          a('doorLockSerials', 'شماره‌های سریال قفل‌های مکانیکی درب')
        ] },
        { title: '۳- گاورنر سرعت', fields: [
          t('govMaker', 'نام تولیدکننده'),
          t('govBrand', 'علامت تجاری'),
          t('govSerial', 'شماره سریال'),
          n('govMechSpeed', 'سرعت عملکرد مکانیکی (m/s)'),
          c('govEngage', 'نوع درگیری', ['یک طرفه', 'دو طرفه'])
        ] },
        { title: '۴- ترمز ایمنی (پاراشوت)', fields: [
          t('safetyMaker', 'نام تولیدکننده'),
          t('safetyBrand', 'علامت تجاری'),
          t('safetyType', 'نوع پاراشوت'),
          n('safetyCapacity', 'ظرفیت (P+Q) (kg)'),
          n('safetySpeed', 'سرعت درگیری (m/s)'),
          t('safetySerial', 'شماره سریال'),
          c('safetyPosition', 'موقعیت نصب در کابین', ['بالا', 'پایین']),
          n('railBladeThickness', 'ضخامت تیغه ریل راهنما (mm)')
        ] },
        { title: '۵- ضربه‌گیرهای ته چاه', fields: [
          t('carBufferMaker', 'ضربه‌گیر کابین — نام تولیدکننده / علامت تجاری'),
          t('carBufferType', 'ضربه‌گیر کابین — نوع'),
          n('carBufferCount', 'ضربه‌گیر کابین — تعداد'),
          n('carBufferCapacity', 'ضربه‌گیر کابین — ظرفیت (kg)'),
          t('carBufferSerials', 'ضربه‌گیر کابین — شماره‌های سریال'),
          t('cwtBufferMaker', 'ضربه‌گیر وزنه تعادل — نام تولیدکننده / علامت تجاری'),
          t('cwtBufferType', 'ضربه‌گیر وزنه تعادل — نوع'),
          n('cwtBufferCount', 'ضربه‌گیر وزنه تعادل — تعداد'),
          n('cwtBufferCapacity', 'ضربه‌گیر وزنه تعادل — ظرفیت (kg)'),
          t('cwtBufferSerials', 'ضربه‌گیر وزنه تعادل — شماره‌های سریال')
        ] },
        { title: '۶- سیستم محرکه', fields: [
          t('motorMaker', 'تولیدکننده موتور'),
          t('motorBrand', 'علامت تجاری'),
          t('motorSerial', 'شماره سریال'),
          c('motorKind', 'نوع', ['سنکرون', 'آسنکرون']),
          n('motorStarts', 'استارت در ساعت'),
          n('motorPower', 'توان نامی (kw)'),
          n('motorVoltage', 'ولتاژ نامی (V)'),
          n('motorCurrent', 'جریان نامی (A)'),
          n('motorFastRpm', 'سرعت دور تند موتور (rpm)'),
          n('motorSlowRpm', 'سرعت دور کند موتور (rpm)'),
          t('brakeType', 'نوع ترمز'),
          c('gearbox', 'گیربکس', ['ندارد', 'دارد']),
          t('gearboxType', 'نوع گیربکس'),
          t('gearboxMaker', 'سازنده گیربکس'),
          t('gearboxRatio', 'نسبت تبدیل گیربکس')
        ] },
        { title: '۷- کابین (اتاقک)', fields: [
          n('carWidth', 'ابعاد: عرض (cm)'),
          n('carDepth', 'ابعاد: عمق (cm)'),
          n('carHeight', 'ابعاد: ارتفاع (cm)'),
          n('carWeight', 'وزن تقریبی (kg)'),
          t('carWallGlassMaker', 'نام تولید کننده شیشه دیواره کابین (در صورت وجود)'),
          t('carWallGlassSpec', 'نوع شیشه و ضخامت / لایه‌ها'),
          c('carDoorType', 'نوع درب کابین', ['تلسکوپی', 'سانترال', 'تاشو']),
          n('carDoorWidth', 'پهنای مفید درب کابین (cm)'),
          n('carDoorHeight', 'ارتفاع مفید درب کابین (cm)'),
          t('carDoorGlassMaker', 'نام تولید کننده شیشه درب کابین (در صورت وجود)'),
          t('carDoorGlassSpec', 'نوع شیشه و ضخامت / لایه‌ها')
        ] },
        { title: '۸- طناب‌های فولادی', fields: [
          t('ropeMaker', 'نام تولید کننده'),
          n('ropeStrands', 'تعداد (رشته)'),
          n('ropeDiameter', 'قطر (mm)'),
          t('ropeType', 'نوع و بافت'),
          n('ropeWeight', 'وزن (gr/m)')
        ] },
        { title: '۹- فلکه‌ها — الف- کششی', fields: [
          t('pulleyMaterial', 'جنس'),
          n('pulleyDiameter', 'قطر (cm)'),
          n('pulleyGrooves', 'تعداد شیار'),
          c('pulleyGrooveType', 'نوع شیار', ['U', 'V']),
          c('pulleyUndercut', 'زیر برش', ['دارد', 'ندارد']),
          c('pulleyHardened', 'سخت‌کاری شیار', ['دارد', 'ندارد']),
          t('pulleyGamma', 'زاویه شیار γ'),
          t('pulleyBeta', 'زاویه زیربرش β'),
          t('pulleyAlpha', 'زاویه پیچش طناب فولادی α')
        ] },
        { title: '۹- فلکه‌ها — ب- هرزگرد', fields: [
          t('idlerRoomMaterial', 'موتورخانه / چاه — جنس'),
          n('idlerRoomDiameter', 'موتورخانه / چاه — قطر (cm)'),
          n('idlerRoomCount', 'موتورخانه / چاه — تعداد فلکه‌ها'),
          n('idlerRoomGrooves', 'موتورخانه / چاه — تعداد شیار'),
          t('idlerRoomMaker', 'موتورخانه / چاه — نام تولیدکننده'),
          t('idlerRoomSerial', 'موتورخانه / چاه — شماره سریال'),
          t('idlerCarMaterial', 'کابین — جنس'),
          n('idlerCarDiameter', 'کابین — قطر (cm)'),
          n('idlerCarCount', 'کابین — تعداد فلکه‌ها'),
          n('idlerCarGrooves', 'کابین — تعداد شیار'),
          t('idlerCarMaker', 'کابین — نام تولیدکننده'),
          t('idlerCarSerial', 'کابین — شماره سریال'),
          t('idlerCwtMaterial', 'وزنه تعادل — جنس'),
          n('idlerCwtDiameter', 'وزنه تعادل — قطر (cm)'),
          n('idlerCwtCount', 'وزنه تعادل — تعداد فلکه‌ها'),
          n('idlerCwtGrooves', 'وزنه تعادل — تعداد شیار'),
          t('idlerCwtMaker', 'وزنه تعادل — نام تولیدکننده'),
          t('idlerCwtSerial', 'وزنه تعادل — شماره سریال')
        ] },
        { title: '۱۱- وزنه تعادل', fields: [
          t('cwtFrameSize', 'ابعاد قاب وزنه (ارتفاع × طول) (cm)'),
          t('cwtChannelSize', 'اندازه ناودانی'),
          n('cwtCount', 'تعداد وزنه'),
          t('cwtMaterial', 'جنس وزنه'),
          t('cwtPieceSize', 'ابعاد وزنه'),
          n('cwtPieceWeight', 'وزن هر عدد (kg)'),
          n('cwtFrameWeight', 'وزن قاب (kg)'),
          n('cwtTotalWeight', 'وزن کل (قاب وزنه و وزنه‌ها) (kg)')
        ] },
        { title: '۱۱- ریل‌های راهنما', fields: [
          t('railMaker', 'نام تولیدکننده'),
          c('railBuild', 'روش ساخت', ['نورد سرد', 'ماشین‌کاری']),
          s('railLube', 'نوع روغن‌کاری', ['خودکار', 'دستی', 'نیاز ندارد']),
          t('carRailType', 'نوع ریل راهنمای کابین'),
          t('carRailDims', 'ابعاد (mm)'),
          n('carRailBlade', 'ضخامت تیغه (mm)'),
          t('cwtRailType', 'نوع ریل راهنمای وزنه تعادل'),
          t('cwtRailDims', 'ابعاد (mm)'),
          n('cwtRailBlade', 'ضخامت تیغه (mm)'),
          n('carBracketGap', 'حداکثر فاصله بین تکیه‌گاه‌های ریل (براکت) کابین (cm)'),
          n('cwtBracketGap', 'حداکثر فاصله بین تکیه‌گاه‌های ریل (براکت) وزنه تعادل (cm)'),
          n('shoeVerticalGap', 'فاصله عمودی بین کفشک‌های کابین (cm)')
        ] },
        { title: '۱۲- کفشک‌های راهنما', fields: [
          c('carShoeType', 'کابین — نوع', ['لغزشی', 'غلطکی']),
          t('carShoeMaker', 'کابین — سازنده'),
          t('carShoeBody', 'کابین — جنس کفشک'),
          t('carShoeLiner', 'کابین — جنس لنت'),
          n('carShoeLinerLength', 'کابین — طول لنت (cm)'),
          c('cwtShoeType', 'وزنه تعادل — نوع', ['لغزشی', 'غلطکی']),
          t('cwtShoeMaker', 'وزنه تعادل — سازنده'),
          t('cwtShoeBody', 'وزنه تعادل — جنس کفشک'),
          t('cwtShoeLiner', 'وزنه تعادل — جنس لنت'),
          n('cwtShoeLinerLength', 'وزنه تعادل — طول لنت (cm)')
        ] },
        { title: '۱۳- تابلوفرمان', fields: [
          t('panelMaker', 'نام تولیدکننده تابلو'),
          t('panelModel', 'نام مدل'),
          c('panelKind', 'نوع', ['دوسرعته', 'VVVF']),
          t('panelSerial', 'شماره سریال'),
          s('panelSystem', 'نوع سیستم', ['پوش باتن', 'کلکتیو (آپ/داون/فول)', 'کلکتیو سلکتیو']),
          s('panelType', 'نوع تابلو فرمان', ['رله‌ای', 'الکترونیک دیجیتالی', 'میکروپروسسور']),
          t('rescueMaker', 'تولیدکننده سیستم نجات اضطراری خودکار (در صورت وجود)'),
          c('rescueType', 'نوع سیستم نجات اضطراری خودکار', ['باتری', 'UPS', 'سایر'])
        ] },
        { title: '۱۴- تراولینگ کابل', fields: [
          t('travelMaker', 'نام تولید کننده'),
          t('travelType', 'نوع'),
          t('travelStrands', 'تعداد و اندازه رشته‌ها'),
          n('travelWeight', 'وزن (kg/m)')
        ] },
        { title: '۱۵- وسایل حفاظتی برای جلوگیری از اضافه سرعت کابین به سمت بالا (در صورت وجود)', fields: [
          t('overspeedType', 'نوع و نام تولیدکننده پایشگر سرعت'),
          t('overspeedSerial', 'شماره سریال'),
          n('overspeedSpeed', 'سرعت عملکرد (درگیری) قسمت پایش (m/s)'),
          t('overspeedActorMaker', 'نام تولید کننده قسمت عمل کننده'),
          t('overspeedActorSerial', 'شماره سریال قسمت عمل کننده'),
          s('overspeedActorPlace', 'بر روی قطعه عمل کننده', ['کابین', 'وزنه تعادل', 'طناب‌های اصلی یا جبران', 'فلکه کششی موتور یا روی محور فلکه کششی'])
        ] },
        { title: 'مهر و امضاء', note: 'مهر و امضاء مجاز — شرکت عرضه کننده آسانسور', fields: [
          t('supplierSign', 'نام و امضاء مجاز شرکت عرضه‌کننده آسانسور'),
          t('signDate', 'تاریخ', today)
        ] }
      ]
    }
  ];
})();
